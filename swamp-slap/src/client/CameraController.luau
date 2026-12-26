local UserInputService = game:GetService("UserInputService")
local VRService = game:GetService("VRService")
local StarterGui = game:GetService("StarterGui")

local Config = require(game:GetService("ReplicatedStorage").Shared.Config)
local Input = require(script.Parent.InputController)

local Camera = { yaw = 0, turned = false }
local camera = workspace.CurrentCamera

function Camera.start()
	if Input.isVR then
		pcall(function()
			StarterGui:SetCore("VRLaserPointerMode", 0)
			StarterGui:SetCore("VREnableControllerModels", false)
		end)
		VRService.AutomaticScaling = Enum.VRScaling.Off
	else
		-- Roblox's own camera: smooth, no shake, obeys the sensitivity in the Esc menu.
		UserInputService.MouseIconEnabled = true
	end
end

function Camera.bind(character)
	camera = workspace.CurrentCamera
	if Input.isVR then
		VRService:RecenterUserHeadCFrame()
	else
		camera.CameraType = Enum.CameraType.Custom
		camera.CameraSubject = character:WaitForChild("Humanoid")
	end
end

function Camera.update(root)
	Camera.turned = false
	if not Input.isVR then
		return
	end
	if Input.turn ~= 0 then
		Camera.yaw -= Input.turn * math.rad(Config.SNAP_TURN_DEGREES)
		Camera.turned = true
	end
	camera.CameraType = Enum.CameraType.Scriptable
	camera.CFrame = CFrame.new(root.Position + Vector3.new(0, 1.5, 0)) * CFrame.Angles(0, Camera.yaw, 0)
end

return Camera
