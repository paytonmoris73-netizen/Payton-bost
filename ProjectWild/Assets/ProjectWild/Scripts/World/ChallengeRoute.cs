using ProjectWild.Player;
using UnityEngine;

namespace ProjectWild.World
{
    /// <summary>
    /// A timed movement route. Child transforms are checkpoints, visited in order.
    /// Distance checks only, so it costs next to nothing.
    /// </summary>
    public class ChallengeRoute : MonoBehaviour
    {
        public string routeName = "Route";
        public float checkpointRadius = 1f;
        public TextMesh board;
        public VRPlayerController player;

        int next;
        float started, best = float.MaxValue;

        void Start() => Show("touch the first ring");

        void Update()
        {
            if (player == null || player.Simulator == null || transform.childCount < 2) return;
            Vector3 p = player.Simulator.Head;
            float r2 = checkpointRadius * checkpointRadius;
            // Returning to the start restarts the run.
            if ((p - transform.GetChild(0).position).sqrMagnitude < r2)
            {
                next = 1;
                started = Time.time;
                Show("go!");
                return;
            }
            if (next == 0 || (p - transform.GetChild(next).position).sqrMagnitude >= r2) return;
            next++;
            player.rightHand.Vibrate(0.5f, 0.08f);
            float time = Time.time - started;
            if (next < transform.childCount) { Show($"checkpoint {next - 1}/{transform.childCount - 1}  {time:0.0}s"); return; }
            best = Mathf.Min(best, time);
            next = 0;
            Show($"finished {time:0.00}s  best {best:0.00}s");
        }

        void Show(string text) { if (board != null) board.text = routeName + "\n" + text; }

        void OnDrawGizmos()
        {
            Gizmos.color = Color.magenta;
            for (int i = 0; i < transform.childCount; i++)
            {
                Gizmos.DrawWireSphere(transform.GetChild(i).position, checkpointRadius);
                if (i > 0) Gizmos.DrawLine(transform.GetChild(i - 1).position, transform.GetChild(i).position);
            }
        }
    }
}
