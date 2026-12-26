-- The client moves its own body (needed for VR feel); the server rejects impossible moves.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Math = require(ReplicatedStorage.Shared.MovementMath)
local Remotes = require(ReplicatedStorage.Shared.Remotes)

local Validation = { hands = {} }
local last = {} -- [player] = { position, time, character }
local lastHands = {}
local graceUntil = {} -- packets sent before a teleport may still arrive

-- call before the server itself teleports someone
function Validation.forget(player)
	last[player] = nil
	graceUntil[player] = os.clock() + 1
end

local function rootOf(player)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if humanoid and humanoid.Health > 0 then
		return character:FindFirstChild("HumanoidRootPart")
	end
	return nil
end
Validation.rootOf = rootOf

-- Did the body pass through something solid and fixed since the last check?
local function throughWall(from, to, character)
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.RespectCanCollide = true
	params.FilterDescendantsInstances = { character }
	local delta = to - from
	local hit = workspace:Raycast(from, delta, params)
	if not hit or not hit.Instance.Anchored or hit.Instance:GetAttribute("Moving") then
		return false
	end
	-- a wall counts only if the line goes in one side and out the other
	local back = workspace:Raycast(to, -delta, params)
	return back ~= nil and back.Instance == hit.Instance
end

local function check()
	local now = os.clock()
	for _, player in Players:GetPlayers() do
		local root = rootOf(player)
		if not root or (graceUntil[player] or 0) > now then
			last[player] = nil
			continue
		end
		local previous = last[player]
		if previous and previous.character == player.Character then
			local elapsed = now - previous.time
			if not Math.plausibleMove(previous.position, root.Position, elapsed, Config.MAX_SPEED, Config.MAX_FALL)
				or throughWall(previous.position, root.Position, player.Character) then
				player.Character:PivotTo(CFrame.new(previous.position))
				root.AssemblyLinearVelocity = Vector3.zero
				previous.time = now
				continue
			end
		end
		last[player] = { position = root.Position, time = now, character = player.Character }
	end
end

function Validation.start()
	Remotes.Hands.OnServerEvent:Connect(function(player, left, right)
		local root = rootOf(player)
		if not root or typeof(left) ~= "Vector3" or typeof(right) ~= "Vector3" then
			return
		end
		local now = os.clock()
		if lastHands[player] and now - lastHands[player] < 1 / 30 then
			return
		end
		for _, position in { left, right } do
			if position ~= position or not ((position - root.Position).Magnitude <= 16) then
				return
			end
		end
		lastHands[player] = now
		Validation.hands[player] = { left, right, time = now }
		for _, other in Players:GetPlayers() do
			local otherRoot = rootOf(other)
			if other ~= player and otherRoot and (otherRoot.Position - root.Position).Magnitude < 350 then
				Remotes.Hands:FireClient(other, player.UserId, left, right)
			end
		end
	end)
	Players.PlayerRemoving:Connect(function(player)
		last[player], lastHands[player], graceUntil[player], Validation.hands[player] = nil, nil, nil, nil
	end)
	task.spawn(function()
		while task.wait(0.15) do
			check()
		end
	end)
end

return Validation
