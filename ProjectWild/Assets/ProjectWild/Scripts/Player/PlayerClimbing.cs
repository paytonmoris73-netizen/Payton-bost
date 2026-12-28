using ProjectWild.Core;
using UnityEngine;

namespace ProjectWild.Player
{
    /// <summary>Feedback for climbing and swinging. The movement itself lives in the simulator.</summary>
    public class PlayerClimbing : MonoBehaviour
    {
        HandMode lastLeft, lastRight;

        public bool Holding { get; private set; }

        public void Observe(LocomotionSimulator sim, VRHandController left, VRHandController right)
        {
            Feedback(sim.Left.mode, ref lastLeft, left);
            Feedback(sim.Right.mode, ref lastRight, right);
            Holding = IsHold(sim.Left.mode) || IsHold(sim.Right.mode);
        }

        static bool IsHold(HandMode m) => m == HandMode.Gripping || m == HandMode.Swinging;

        static void Feedback(HandMode now, ref HandMode last, VRHandController hand)
        {
            if (now == last) return;
            if (IsHold(now)) hand.Vibrate(0.6f, 0.05f);
            else if (now == HandMode.Planted) hand.Vibrate(0.2f, 0.02f);
            last = now;
        }
    }
}
