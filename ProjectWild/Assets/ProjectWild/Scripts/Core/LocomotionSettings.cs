using System;

namespace ProjectWild.Core
{
    /// <summary>All movement tuning. Each mechanic can be switched off on its own.</summary>
    [Serializable]
    public class LocomotionSettings
    {
        // Body
        public float bodyRadius = 0.22f;
        public float bodyDrop = 0.55f;        // head centre down to the lower sphere of the body capsule
        public float handRadius = 0.06f;
        public float maxArmLength = 1.1f;     // tracked hands further than this from the head are clamped
        public float unstickDistance = 0.6f;  // a hand this far from where it is planted lets go
        public float maxHandSpeed = 14f;      // faster than this between frames is a tracking glitch
        public float gravity = 9.81f;
        public float airDrag = 0.08f;
        public float maxSpeed = 9f;
        public float terminalSpeed = 14f;
        public float walkableSlope = 50f;     // degrees

        // Arm locomotion
        public bool armLocomotion = true;
        public float sensitivity = 1f;        // player preference, scales push distance
        public float releaseMultiplier = 1.1f;
        public float maxReleaseSpeed = 7f;
        public float velocityWindow = 0.1f;   // seconds of push history averaged on release
        public float groundFriction = 9f;
        public float wallHoldGravity = 0.35f; // fraction of gravity while pressing a wall without gripping

        // Climbing
        public bool climbing = true;
        public float grabReach = 0.1f;

        // Wall bouncing
        public bool wallBounce = true;
        public float bounceStrength = 0.55f;
        public float minBounceSpeed = 2f;
        public float maxBounceSpeed = 5f;

        // Swinging
        public bool swinging = true;
        public float swingPump = 1.2f;
        public float swingDrag = 0.15f;
        public float swingReleaseMultiplier = 1.15f;

        // Jumping
        public bool physicalJump = true;
        public float physicalJumpThreshold = 0.9f; // upward head speed (m/s)
        public float physicalJumpBoost = 1.6f;
        public bool buttonJump = false;      // off: all movement comes from the body and arms
        public float buttonJumpSpeed = 3.2f;

        // Sliding
        public bool sliding = true;
        public float slideDrag = 0.25f;

        // Launch pads
        public bool launchPads = true;
    }
}
