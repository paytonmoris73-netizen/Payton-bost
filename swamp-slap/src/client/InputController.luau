-- Turns mouse, keys, gamepad and touch into "left hand", "right hand", "slide".
local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")

local Input = {
	isVR = UserInputService.VREnabled,
	held = { false, false },
	pressed = { false, false }, -- true for one frame
	released = { false, false },
	slide = false,
	turn = 0, -- VR snap turn request: -1, 0 or 1
}

local controls
function Input.moveVector()
	if not controls then
		local module = Players.LocalPlayer:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule", 5)
		if not module then
			return Vector3.zero
		end
		controls = require(module):GetControls()
	end
	return controls:GetMoveVector()
end

function Input.endFrame()
	Input.pressed = { false, false }
	Input.released = { false, false }
	Input.turn = 0
end

local function handAction(index)
	return function(_, state)
		if state == Enum.UserInputState.Begin then
			Input.held[index], Input.pressed[index] = true, true
		elseif state == Enum.UserInputState.End or state == Enum.UserInputState.Cancel then
			Input.held[index], Input.released[index] = false, true
		end
		return Enum.ContextActionResult.Pass
	end
end

function Input.start()
	if Input.isVR then
		-- triggers grip swing ropes
		ContextActionService:BindAction("LeftHand", handAction(1), false, Enum.KeyCode.ButtonL2)
		ContextActionService:BindAction("RightHand", handAction(2), false, Enum.KeyCode.ButtonR2)
		local turned = false
		UserInputService.InputChanged:Connect(function(input)
			if input.KeyCode == Enum.KeyCode.Thumbstick2 then
				local x = input.Position.X
				if not turned and math.abs(x) > 0.7 then
					Input.turn, turned = math.sign(x), true
				elseif math.abs(x) < 0.3 then
					turned = false
				end
			end
		end)
		return
	end

	local touch = UserInputService.TouchEnabled
	ContextActionService:BindAction("LeftHand", handAction(1), touch, Enum.KeyCode.Q, Enum.KeyCode.ButtonL2)
	ContextActionService:BindAction("RightHand", handAction(2), touch, Enum.KeyCode.E, Enum.KeyCode.ButtonR2)
	ContextActionService:BindAction("Slide", function(_, state)
		Input.slide = state == Enum.UserInputState.Begin
		return Enum.ContextActionResult.Pass
	end, touch, Enum.KeyCode.LeftShift, Enum.KeyCode.ButtonB)
	if touch then
		for name, info in { LeftHand = { "L", -150 }, RightHand = { "R", -80 }, Slide = { "Slide", -220 } } do
			ContextActionService:SetTitle(name, info[1])
			ContextActionService:SetPosition(name, UDim2.new(1, info[2], 1, -170))
		end
	end

	-- left click alternates hands (right drag stays free for the camera)
	local nextHand, clicking = 1, nil
	UserInputService.InputBegan:Connect(function(input, processed)
		if input.UserInputType == Enum.UserInputType.MouseButton1 and not processed then
			clicking, nextHand = nextHand, 3 - nextHand
			handAction(clicking)(nil, Enum.UserInputState.Begin)
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 and clicking then
			handAction(clicking)(nil, Enum.UserInputState.End)
			clicking = nil
		end
	end)
end

return Input
