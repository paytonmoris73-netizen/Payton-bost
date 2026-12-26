-- Turns hand contacts into body velocity. Roblox physics still does collision and gravity.
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Math = require(ReplicatedStorage.Shared.MovementMath)
local Input = require(script.Parent.InputController)
local Hands = require(script.Parent.HandController)
local Camera = require(script.Parent.CameraController)

local Movement = {}

local camera = workspace.CurrentCamera
local root, humanoid, upright
local facing = 0
local wasTouching = false
local groundParams = RaycastParams.new()
groundParams.FilterType = Enum.RaycastFilterType.Exclude
groundParams.RespectCanCollide = true

function Movement.root()
	return if root and root.Parent and humanoid.Health > 0 then root else nil
end

function Movement.bind(character)
	humanoid = character:WaitForChild("Humanoid")
	local newRoot = character:WaitForChild("HumanoidRootPart")
	humanoid.PlatformStand = true -- no Roblox walking or jumping
	humanoid.UseJumpPower = true
	humanoid.JumpPower = 0 -- also hides the mobile jump button
	local slick = PhysicalProperties.new(1, 0, 0, 100, 1) -- drag is applied in code instead
	for _, item in character:GetDescendants() do
		if item:IsA("BasePart") then
			item.CustomPhysicalProperties = slick
		end
	end
	local attachment = Instance.new("Attachment")
	attachment.Parent = newRoot
	upright = Instance.new("AlignOrientation")
	upright.Mode = Enum.OrientationAlignmentMode.OneAttachment
	upright.Attachment0 = attachment
	upright.RigidityEnabled = true
	upright.Parent = newRoot
	root = newRoot
end

local function ground()
	groundParams.FilterDescendantsInstances = { root.Parent, camera }
	return workspace:Spherecast(root.Position, 0.9, Vector3.new(0, -2.8, 0), groundParams)
end

local function surfaceOf(part, material)
	local tag = part and part:GetAttribute("Surface")
	if tag then
		return tag
	end
	if material == Enum.Material.Ice or material == Enum.Material.Glacier then
		return "Ice"
	end
	return nil
end

local function vr(velocity, dt)
	local push, count, swung = Vector3.zero, 0, false
	for _, hand in Hands.list do
		if hand.anchorPart then
			local surface = surfaceOf(hand.anchorPart, hand.material)
			if surface == "Swing" then
				velocity = Math.swing(root.Position, velocity, Hands.contactPoint(hand), 7)
				swung = true
			elseif surface == "Bounce" and hand.justTouched then
				velocity = Math.bounce(velocity, hand.normal, hand.anchorPart:GetAttribute("Power") or Config.BOUNCE_POWER)
				Hands.release(hand)
				hand.cooldown = 0.3
			else
				local delta = Hands.contactPoint(hand) - hand.target
				if surface == "Ice" then
					delta *= 0.3 -- hands slip
				end
				push += delta
				count += 1
			end
		end
	end
	if count > 0 then
		velocity = push / count / math.max(dt, 1 / 90)
	elseif wasTouching and not swung then
		velocity *= Config.LAUNCH_BOOST
	end
	wasTouching = count > 0
	return velocity
end

local function flat(velocity, dt, onGround)
	local move = Input.moveVector()
	local look = camera.CFrame.LookVector
	local forward = Math.unit(Math.flat(look))
	local right = Math.unit(Math.flat(camera.CFrame.RightVector))
	local steer = Math.unit(right * move.X - forward * move.Z)
	local direction = if steer.Magnitude > 0 then steer else forward
	if direction.Magnitude > 0 then
		facing = math.atan2(-direction.X, -direction.Z)
	end

	for i, hand in Hands.list do
		if not hand.anchorPart then
			-- jumping off: let go of a wall
			if Input.released[i] and hand.wasClimbing then
				hand.wasClimbing = false
				-- only leap once neither hand is holding on
				if not Hands.list[3 - i].anchorPart then
					velocity = Math.wallKick(look, hand.lastNormal, Config.WALL_KICK)
				end
			end
			continue
		end
		local surface = surfaceOf(hand.anchorPart, hand.material)
		local point = Hands.contactPoint(hand)
		hand.lastNormal = hand.normal
		if surface == "Swing" then
			velocity = Math.swing(root.Position, velocity, point, 7) + steer * Config.AIR_STEER * dt * 2
		elseif surface == "Bounce" then
			if hand.justTouched then
				velocity = Math.bounce(velocity, hand.normal, hand.anchorPart:GetAttribute("Power") or Config.BOUNCE_POWER)
			end
		elseif hand.normal.Y > 0.7 then
			if hand.justTouched then
				local grip = if surface == "Ice" then 0.6 else 1
				velocity = Math.groundPush(velocity, direction, Config.PUSH_POWER * grip, Config.PUSH_HOP)
			end
		elseif surface ~= "Ice" then
			-- wall or ceiling: hold on. Grab higher with the other hand to climb.
			local other = Hands.list[3 - i]
			if not (other.anchorPart and Hands.contactPoint(other).Y > point.Y) then
				local goal = point + hand.normal * 1.5 - Vector3.new(0, Config.HANG_DISTANCE, 0)
				velocity = (goal - root.Position) * Config.CLIMB_STIFFNESS
				hand.wasClimbing = true
			end
		elseif hand.justTouched then
			velocity = Math.wallKick(look, hand.normal, Config.WALL_KICK * 0.7)
		end
	end

	if not onGround and steer.Magnitude > 0 and velocity:Dot(steer) < 30 then
		velocity += steer * Config.AIR_STEER * dt
	end
	return velocity
end

function Movement.update(dt)
	camera = workspace.CurrentCamera
	local floor = ground()
	local velocity = root.AssemblyLinearVelocity

	velocity = if Input.isVR then vr(velocity, dt) else flat(velocity, dt, floor ~= nil)

	if floor then
		local surface = surfaceOf(floor.Instance, floor.Material)
		if surface == "Bounce" and velocity.Y <= 1 then
			velocity = Math.bounce(velocity, floor.Normal, floor.Instance:GetAttribute("Power") or Config.BOUNCE_POWER)
		elseif velocity.Y <= 1 then
			local rate = if surface == "Ice" then Config.ICE_DRAG elseif Input.slide then Config.SLIDE_DRAG else Config.GROUND_DRAG
			velocity = Math.drag(velocity, rate, dt)
		end
	else
		velocity = Math.drag(velocity, Config.AIR_DRAG, dt)
	end

	root.AssemblyLinearVelocity = Math.clampSpeed(velocity, Config.MAX_SPEED, Config.MAX_FALL)
	upright.CFrame = CFrame.Angles(0, if Input.isVR then Camera.yaw else facing, 0)
	Input.endFrame()
end

return Movement
