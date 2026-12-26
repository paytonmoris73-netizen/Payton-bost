-- Every map runs its own infection-tag round when two or more frogs are on it.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Moods = require(ReplicatedStorage.Shared.Moods)
local Validation = require(script.Parent.MovementValidation)

local Tag = {}

local function playersIn(zone)
	local list = {}
	for _, player in Players:GetPlayers() do
		if player:GetAttribute("Zone") == zone and Validation.rootOf(player) then
			table.insert(list, player)
		end
	end
	return list
end

local function canTag(tagger, target)
	local a, b = Validation.rootOf(tagger), Validation.rootOf(target)
	if not a or not b then
		return false
	end
	if (a.Position - b.Position).Magnitude <= Config.TOUCH_REACH then
		return true
	end
	local hands = Validation.hands[tagger]
	if hands and os.clock() - hands.time < 0.5 then
		return (hands[1] - b.Position).Magnitude <= Config.TAG_REACH or (hands[2] - b.Position).Magnitude <= Config.TAG_REACH
	end
	return false
end

local function say(list, text)
	for _, player in list do
		player:SetAttribute("Status", text)
	end
end

local function round(zone)
	while true do
		task.wait(1)
		local list = playersIn(zone)
		if #list < Config.MIN_PLAYERS then
			say(list, "Waiting for another frog to play tag")
			continue
		end
		for seconds = Config.INTERMISSION_SECONDS, 1, -1 do
			say(playersIn(zone), "Tag starts in " .. seconds)
			task.wait(1)
		end
		list = playersIn(zone)
		if #list < Config.MIN_PLAYERS then
			continue
		end

		local playing, safeUntil = {}, {}
		for _, player in list do
			playing[player] = true
		end
		local first = list[math.random(#list)]
		first:SetAttribute("It", true)
		safeUntil[first] = os.clock() + 3

		local ends = os.clock() + Config.ROUND_SECONDS
		local frogs, hunters = 1, 1
		while os.clock() < ends and frogs > 0 and hunters > 0 do
			task.wait(0.1)
			local current = playersIn(zone)
			frogs, hunters = 0, 0
			for _, tagger in current do
				if playing[tagger] and tagger:GetAttribute("It") and (safeUntil[tagger] or 0) <= os.clock() then
					for _, target in current do
						if playing[target] and not target:GetAttribute("It") and canTag(tagger, target) then
							target:SetAttribute("It", true)
							safeUntil[target] = os.clock() + 2
						end
					end
				end
			end
			for _, player in current do
				if playing[player] then
					if player:GetAttribute("It") then
						hunters += 1
					else
						frogs += 1
					end
				end
			end
			say(current, `{frogs} frogs left - {math.ceil(ends - os.clock())}s`)
		end

		for player in playing do
			player:SetAttribute("It", nil)
		end
		say(playersIn(zone), if frogs > 0 then "Frogs survived!" else "Everyone got slapped!")
		task.wait(4)
	end
end

function Tag.start()
	for zone in Moods do
		if zone ~= "Lobby" then
			task.spawn(round, zone)
		end
	end
	-- leaving for the lobby drops you out of the round
	local function added(player)
		player:GetAttributeChangedSignal("Zone"):Connect(function()
			player:SetAttribute("It", nil)
			player:SetAttribute("Status", nil)
		end)
	end
	Players.PlayerAdded:Connect(added)
	for _, player in Players:GetPlayers() do
		added(player)
	end
end

return Tag
