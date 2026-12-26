-- Pure functions only, so they can be tested outside Roblox.
local Math = {}

function Math.flat(v)
	return Vector3.new(v.X, 0, v.Z)
end

function Math.unit(v)
	return if v.Magnitude > 1e-4 then v.Unit else Vector3.zero
end

function Math.clampSpeed(v, maxSpeed, maxFall)
	local horizontal = Math.flat(v)
	if horizontal.Magnitude > maxSpeed then
		horizontal = horizontal.Unit * maxSpeed
	end
	return horizontal + Vector3.new(0, math.clamp(v.Y, -maxFall, maxSpeed), 0)
end

-- Frame-rate independent drag on horizontal speed.
function Math.drag(v, rate, dt)
	local keep = math.exp(-rate * dt)
	return Vector3.new(v.X * keep, v.Y, v.Z * keep)
end

-- Flat-screen push off the floor.
function Math.groundPush(velocity, direction, power, hop)
	local horizontal = Math.flat(velocity) + Math.unit(Math.flat(direction)) * power
	return horizontal + Vector3.new(0, math.max(velocity.Y, hop), 0)
end

-- Kick off a wall toward where you look, mirrored if you look into it.
function Math.wallKick(look, normal, power)
	local direction = Math.unit(look)
	local into = direction:Dot(normal)
	if into < 0 then
		direction -= normal * (2 * into)
	end
	return Math.unit(direction + normal * 0.4 + Vector3.new(0, 0.3, 0)) * power
end

-- Rope: free inside the length, cannot stretch past it.
function Math.swing(position, velocity, anchor, length)
	local offset = position - anchor
	if offset.Magnitude <= length then
		return velocity
	end
	local outward = offset.Unit
	local away = velocity:Dot(outward)
	if away > 0 then
		velocity -= outward * away
	end
	return velocity - outward * ((offset.Magnitude - length) * 6)
end

function Math.bounce(velocity, normal, power)
	return velocity - normal * velocity:Dot(normal) + normal * power
end

-- Server check: could a player really have moved this far in this time?
function Math.plausibleMove(from, to, elapsed, maxSpeed, maxFall)
	local delta = to - from
	local slack = 8
	return Math.flat(delta).Magnitude <= maxSpeed * elapsed * 1.4 + slack
		and delta.Y <= maxSpeed * elapsed * 1.4 + slack
		and -delta.Y <= maxFall * elapsed * 1.4 + slack
end

return Math
