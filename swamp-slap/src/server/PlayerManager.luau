local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)

local PlayerManager = {}

function PlayerManager.paint(player)
	local character = player.Character
	if not character then
		return
	end
	local color = if player:GetAttribute("It") then Config.IT_COLOR else Config.FROG_COLOR
	for _, item in character:GetDescendants() do
		if item:IsA("BasePart") and item.Name ~= "HumanoidRootPart" and not item:GetAttribute("Eye") then
			item.Color = color
		end
	end
end

local function addEyes(character)
	local head = character:WaitForChild("Head", 5)
	if not head then
		return
	end
	for _, x in { -0.4, 0.4 } do
		for _, info in { { 0.6, Color3.new(1, 1, 1), -0.35 }, { 0.28, Color3.new(0, 0, 0), -0.62 } } do
			local eye = Instance.new("Part")
			eye.Shape = Enum.PartType.Ball
			eye.Size = Vector3.one * info[1]
			eye.Color = info[2]
			eye.CanCollide, eye.CanQuery, eye.Massless = false, false, true
			eye:SetAttribute("Eye", true)
			eye.CFrame = head.CFrame * CFrame.new(x, 0.6, info[3])
			local weld = Instance.new("WeldConstraint")
			weld.Part0, weld.Part1 = head, eye
			weld.Parent = eye
			eye.Parent = character
		end
	end
end

function PlayerManager.start()
	local function added(player)
		player:SetAttribute("Zone", "Lobby")
		player.CharacterAdded:Connect(function(character)
			player:SetAttribute("Zone", "Lobby")
			addEyes(character)
			task.wait(0.5) -- let the avatar finish loading
			PlayerManager.paint(player)
		end)
		player:GetAttributeChangedSignal("It"):Connect(function()
			PlayerManager.paint(player)
		end)
	end
	Players.PlayerAdded:Connect(added)
	for _, player in Players:GetPlayers() do
		added(player)
	end
end

return PlayerManager
