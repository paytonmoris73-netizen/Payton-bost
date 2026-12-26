-- Tracks both hands, finds what they touch, and draws them.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local VRService = game:GetService("VRService")

local Config = require(ReplicatedStorage.Shared.Config)
local Remotes = require(ReplicatedStorage.Shared.Remotes)
local Input = require(script.Parent.InputController)
local Camera = require(script.Parent.CameraController)

local Hand = { list = {} }
local camera = workspace.CurrentCamera
local params = RaycastParams.new()
params.FilterType = Enum.RaycastFilterType.Exclude
params.RespectCanCollide = true
params.CollisionGroup = "Default"

local function ball(parent)
	local p = Instance.new("Part")
	p.Shape = Enum.PartType.Ball
	p.Size = Vector3.one * Config.HAND_RADIUS * 2.6
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Color = Config.FROG_COLOR
	p.Parent = parent
	return p
end

local handFolder = Instance.new("Folder")
handFolder.Name = "Hands"

for i = 1, 2 do
	Hand.list[i] = { side = if i == 1 then -1 else 1, part = nil, anchorPart = nil, localPoint = nil, normal = nil, last = nil, cooldown = 0 }
end

function Hand.contactPoint(hand)
	return hand.anchorPart.CFrame:PointToWorldSpace(hand.localPoint) -- follows moving platforms
end

function Hand.release(hand)
	hand.anchorPart, hand.localPoint, hand.normal = nil, nil, nil
end

function Hand.reset()
	for _, hand in Hand.list do
		Hand.release(hand)
		hand.last = nil
	end
end

local function attach(hand, hit)
	local point = hit.Position + hit.Normal * Config.HAND_RADIUS
	hand.anchorPart = if hit.Instance:IsA("Terrain") then workspace.Terrain else hit.Instance
	hand.localPoint = hand.anchorPart.CFrame:PointToObjectSpace(point)
	hand.normal = hit.Normal
	hand.material = hit.Material
	hand.justTouched = true
	local sound = Instance.new("Sound")
	sound.SoundId = "rbxasset://sounds/action_footsteps_plastic.mp3"
	sound.Volume = 0.6
	sound.PlayOnRemove = true
	sound.Parent = SoundService
	sound:Destroy()
end

local function updateVR(hand, index, root, dt)
	local head = VRService:GetUserCFrame(Enum.UserCFrame.Head)
	local raw = VRService:GetUserCFrame(if index == 1 then Enum.UserCFrame.LeftHand else Enum.UserCFrame.RightHand).Position
	local reach = head.Position + (raw - head.Position) * Config.ARM_LENGTH
	local world = camera.CFrame * reach
	local headWorld = camera.CFrame * head.Position
	local offset = reach - head.Position
	local moved = if hand.last then camera.CFrame:VectorToWorldSpace(offset - hand.last) else Vector3.zero
	hand.last = offset
	if Camera.turned then
		Hand.release(hand)
	end
	hand.target = world

	if hand.anchorPart then
		local point = Hand.contactPoint(hand)
		local swinging = hand.anchorPart:GetAttribute("Surface") == "Swing"
		local lifting = not swinging and moved:Dot(hand.normal) / dt > Config.LIFT_SPEED
		-- swing grips are held with the trigger; other contacts end when you lift off
		if lifting or (swinging and not Input.held[index]) or (not swinging and (world - point).Magnitude > 4) or not hand.anchorPart.Parent then
			Hand.release(hand)
			hand.cooldown = 0.08
		end
	elseif hand.cooldown <= 0 then
		local hit = workspace:Spherecast(headWorld, Config.HAND_RADIUS, world - headWorld, params)
		if hit then
			attach(hand, hit)
		end
	end
	hand.part.Position = if hand.anchorPart then Hand.contactPoint(hand) else world
end

local function updateFlat(hand, index, root, dt)
	local look = camera.CFrame.LookVector
	local rest = root.Position + root.CFrame.RightVector * hand.side * 1.8 - Vector3.new(0, 0.8, 0)

	if hand.anchorPart and (not Input.held[index] or not hand.anchorPart.Parent) then
		Hand.release(hand)
	end
	if Input.pressed[index] and hand.cooldown <= 0 then
		local right = camera.CFrame.RightVector * hand.side
		local origin = root.Position + Vector3.new(0, 1, 0)
		-- aim where you look; fall back to the floor beside you
		local hit = workspace:Spherecast(origin, Config.HAND_RADIUS, look * Config.REACH, params)
			or workspace:Spherecast(origin, Config.HAND_RADIUS, (Vector3.new(0, -1, 0) + right * 0.35) * 6, params)
		if hit then
			attach(hand, hit)
			hand.cooldown = Config.PUSH_COOLDOWN
		end
	end
	local target = if hand.anchorPart then Hand.contactPoint(hand) else rest
	hand.part.Position = hand.part.Position:Lerp(target, 1 - math.exp(-25 * dt))
	if (hand.part.Position - root.Position).Magnitude > 30 then
		hand.part.Position = rest
	end
end

function Hand.update(root, dt)
	camera = workspace.CurrentCamera
	handFolder.Parent = camera
	params.FilterDescendantsInstances = { root.Parent, handFolder }
	for i, hand in Hand.list do
		hand.justTouched = false
		hand.cooldown -= dt
		if Input.isVR then
			updateVR(hand, i, root, dt)
		else
			updateFlat(hand, i, root, dt)
		end
	end
end

function Hand.start()
	handFolder.Parent = camera
	for _, hand in Hand.list do
		hand.part = ball(handFolder)
	end

	-- send my hands 20 times a second
	task.spawn(function()
		while task.wait(1 / 20) do
			Remotes.Hands:FireServer(Hand.list[1].part.Position, Hand.list[2].part.Position)
		end
	end)

	-- other players' hands: pooled parts, smoothed between updates
	local others = {}
	Remotes.Hands.OnClientEvent:Connect(function(userId, left, right)
		if userId == Players.LocalPlayer.UserId then
			return
		end
		local entry = others[userId]
		if not entry then
			entry = { ball(handFolder), ball(handFolder), left, right }
			entry[1].Position, entry[2].Position = left, right
			others[userId] = entry
		end
		entry[3], entry[4] = left, right
	end)
	RunService.RenderStepped:Connect(function(dt)
		local alpha = 1 - math.exp(-20 * dt)
		for userId, entry in others do
			local player = Players:GetPlayerByUserId(userId)
			if not player then
				entry[1]:Destroy()
				entry[2]:Destroy()
				others[userId] = nil
				continue
			end
			local color = if player:GetAttribute("It") then Config.IT_COLOR else Config.FROG_COLOR
			entry[1].Color, entry[2].Color = color, color
			entry[1].Position = entry[1].Position:Lerp(entry[3], alpha)
			entry[2].Position = entry[2].Position:Lerp(entry[4], alpha)
		end
		local mine = if Players.LocalPlayer:GetAttribute("It") then Config.IT_COLOR else Config.FROG_COLOR
		for _, hand in Hand.list do
			hand.part.Color = mine
		end
	end)
end

return Hand
