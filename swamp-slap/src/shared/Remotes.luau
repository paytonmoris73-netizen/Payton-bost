local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local function get(className, name)
	if RunService:IsServer() then
		local remote = ReplicatedStorage:FindFirstChild(name)
		if not remote then
			remote = Instance.new(className)
			remote.Name = name
			remote.Parent = ReplicatedStorage
		end
		return remote
	end
	return ReplicatedStorage:WaitForChild(name)
end

return {
	Hands = get("UnreliableRemoteEvent", "Hands"), -- client: left, right / server: userId, left, right
	Notice = get("RemoteEvent", "Notice"), -- server to client text
}
