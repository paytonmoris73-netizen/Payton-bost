using System;

namespace ProjectWild.Core
{
    /// <summary>
    /// All movement tuning. Each mechanic can be switched off on its own.
    /// Tuning pass: every speed is 5% up on the earlier numbers, and the forgiving values
    /// (reach, grip, friction, jump threshold) are eased a little, so a push carries further and
    /// a hold is easier to catch. These are our own numbers; no other game's tuning was copied,
    /// and only a headset can say whether the feel is right.
    /// </summary>
    [Serializable]
    public class LocomotionSettings
    {
        // Body
        public float bodyRadius = 0.22f;
        public float bodyDrop = 0.55f;        // head centre down to the lower sphere of the body capsule
        public float handRadius = 0.06f;
        public float maxArmLength = 1.5f;     // tracked hands further than this from the head are clamped
        public float unstickDistance = 0.95f;  // a hand this far from where it is planted lets go
        public float maxHandSpeed = 14f;      // faster than this between frames is a tracking glitch
        public float gravity = 9.81f;
        public float airDrag = 0.08f;
        public float maxSpeed = 9.45f;
        public float terminalSpeed = 14f;
        public float walkableSlope = 50f;     // degrees

        // Arm locomotion
        public bool armLocomotion = true;
        public float sensitivity = 1f;        // player preference, scales push distance
        public float releaseMultiplier = 1.16f;
        public float maxReleaseSpeed = 7.35f;
        public float velocityWindow = 0.11f;   // seconds of push history averaged on release
        public float groundFriction = 8.2f;
        public float wallHoldGravity = 0.3f; // fraction of gravity while pressing a wall without gripping

        // Climbing
        public bool climbing = true;
        public float grabReach = 0.14f;

        // Wall bouncing
        public bool wallBounce = true;
        public float bounceStrength = 0.55f;
        public float minBounceSpeed = 1.9f;
        public float maxBounceSpeed = 5.25f;

        // Swinging
        public bool swinging = true;
        public float swingPump = 1.2f;
        public float swingDrag = 0.15f;
        public float swingReleaseMultiplier = 1.2f;

        // Jumping
        public bool physicalJump = true;
        public float physicalJumpThreshold = 0.82f; // upward head speed (m/s)
        public float physicalJumpBoost = 1.68f;
        public bool buttonJump = false;      // off: all movement comes from the body and arms
        public float buttonJumpSpeed = 3.36f;

        // Sliding
        public bool sliding = true;
        public float slideDrag = 0.25f;

        // Launch pads
        public bool launchPads = true;
    }
}
