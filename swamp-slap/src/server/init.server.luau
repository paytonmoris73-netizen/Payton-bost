local MapManager = require(script:WaitForChild("MapManager"))
local PlayerManager = require(script:WaitForChild("PlayerManager"))
local MovementValidation = require(script:WaitForChild("MovementValidation"))
local TagRounds = require(script:WaitForChild("TagRounds"))

PlayerManager.start()
MapManager.start(MovementValidation)
MovementValidation.start()
TagRounds.start()
