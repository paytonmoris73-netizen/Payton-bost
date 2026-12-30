using ProjectWild.Core;
using ProjectWild.Player;
using UnityEngine;

namespace ProjectWild.World
{
    /// <summary>
    /// Throws the player on a ballistic arc to a target, so every launch is predictable.
    /// Tested by distance, so it needs no rigidbodies or trigger events.
    /// </summary>
    public class LaunchPad : MonoBehaviour
    {
        public Transform target;
        [Tooltip("Height of the arc above the higher of the two ends.")]
        public float arcHeight = 2f;
        public float radius = 0.9f;
        public float cooldown = 0.75f;

        VRPlayerController player;
        float readyAt;

        public void Bind(VRPlayerController p) => player = p;

        void Update()
        {
            if (player == null || player.Simulator == null || target == null || Time.time < readyAt) return;
            var sim = player.Simulator;
            Vector3 foot = sim.Head + Vector3.down * (sim.settings.bodyDrop + sim.settings.bodyRadius);
            Vector3 offset = foot - transform.position;
            // Generous vertical tolerance so players on slight slopes still trigger the pad.
            if (Mathf.Abs(offset.y) > 0.6f || offset.x * offset.x + offset.z * offset.z > radius * radius) return;
            readyAt = Time.time + cooldown;
            sim.Launch(Ballistics.Solve(foot, target.position, arcHeight, sim.settings.gravity, sim.settings.airDrag));
            player.leftHand.Vibrate(0.7f, 0.1f);
            player.rightHand.Vibrate(0.7f, 0.1f);
        }

        void OnDrawGizmos()
        {
            if (target == null) return;
            Gizmos.color = Color.yellow;
            Gizmos.DrawLine(transform.position, target.position);
            Gizmos.DrawWireSphere(target.position, 0.4f);
        }
    }
}
