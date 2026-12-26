-- HUD, and per-map sky, fog and ambient sound (client side, so each player sees their own map).
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")

local Remotes = require(ReplicatedStorage.Shared.Remotes)
local Moods = require(ReplicatedStorage.Shared.Moods)
local Input = require(script.Parent.InputController)

local World = {}
local player = Players.LocalPlayer

local function label(parent, y, height)
	local l = Instance.new("TextLabel")
	l.AnchorPoint = Vector2.new(0.5, 0)
	l.Position = UDim2.new(0.5, 0, 0, y)
	l.Size = UDim2.new(0.6, 0, 0, height)
	l.BackgroundTransparency = 1
	l.TextColor3 = Color3.new(1, 1, 1)
	l.TextStrokeTransparency = 0.3
	l.Font = Enum.Font.FredokaOne
	l.TextScaled = true
	l.Text = ""
	l.Parent = parent
	return l
end

function World.start()
	local gui = Instance.new("ScreenGui")
	gui.ResetOnSpawn = false
	local zone = label(gui, 8, 30)
	local status = label(gui, 40, 22)
	local notice = label(gui, 70, 26)
	local help = label(gui, 100, 18)
	help.Text = if Input.isVR
		then "Push off things with your hands"
		else "Click / Q E / triggers: hands. Hold on walls to climb, let go to leap. Shift: slide"
	task.delay(20, function()
		help.Visible = false
	end)
	gui.Parent = player:WaitForChild("PlayerGui")

	local atmosphere = Instance.new("Atmosphere")
	atmosphere.Parent = Lighting
	local ambience = Instance.new("Sound")
	ambience.Looped = true
	ambience.Volume = 0.4
	ambience.Parent = SoundService

	local function apply()
		local name = player:GetAttribute("Zone") or "Lobby"
		local mood = Moods[name]
		zone.Text = mood.Title
		local info = TweenInfo.new(1.5)
		TweenService:Create(Lighting, info, {
			ClockTime = mood.ClockTime, Ambient = mood.Ambient, OutdoorAmbient = mood.Ambient, Brightness = mood.Brightness,
		}):Play()
		TweenService:Create(atmosphere, info, { Color = mood.Fog, Density = mood.Density }):Play()
		ambience:Stop()
		if mood.Sound ~= "" then
			ambience.SoundId = mood.Sound
			ambience:Play()
		end
	end
	player:GetAttributeChangedSignal("Zone"):Connect(apply)
	apply()

	player:GetAttributeChangedSignal("Status"):Connect(function()
		status.Text = player:GetAttribute("Status") or ""
	end)

	local serial = 0
	Remotes.Notice.OnClientEvent:Connect(function(text)
		serial += 1
		local mine = serial
		notice.Text = text
		task.delay(4, function()
			if serial == mine then
				notice.Text = ""
			end
		end)
	end)
end

return World
