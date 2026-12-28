using ProjectWild.Core;
using UnityEngine;

namespace ProjectWild.Player
{
    /// <summary>Controller button jump. Arm jumps and physical jumps are part of the simulator.</summary>
    public class PlayerJumping : MonoBehaviour
    {
        public void Handle(LocomotionSimulator sim, VRHandController rightHand)
        {
            if (rightHand.PrimaryPressed) sim.ButtonJump();
        }
    }
}
