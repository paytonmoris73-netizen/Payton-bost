local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local InputController = require(script:WaitForChild("InputController"))
local HandController = require(script:WaitForChild("HandController"))
local MovementController = require(script:WaitForChild("MovementController"))
local CameraController = require(script:WaitForChild("CameraController"))
local WorldController = require(script:WaitForChild("WorldController"))

local player = Players.LocalPlayer

InputController.start()
HandController.start()
CameraController.start()
WorldController.start()

local function setup(character)
	MovementController.bind(character)
	HandController.reset()
	CameraController.bind(character)
end
player.CharacterAdded:Connect(setup)
if player.Character then
	task.spawn(setup, player.Character)
end

-- Order matters: camera, then hands, then body.
RunService:BindToRenderStep("SwampSlap", Enum.RenderPriority.Camera.Value + 1, function(dt)
	dt = math.min(dt, 1 / 20) -- a lag spike must not fling anyone
	local root = MovementController.root()
	if not root then
		return
	end
	CameraController.update(root)
	HandController.update(root, dt)
	MovementController.update(dt)
end)
