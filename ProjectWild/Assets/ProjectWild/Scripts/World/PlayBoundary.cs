using System.Collections.Generic;
using UnityEngine;
using UnityEngine.XR;

namespace ProjectWild.World
{
    /// <summary>
    /// Draws the headset's play area on the virtual floor when the runtime reports one.
    /// The Quest system Guardian stays active either way; this is only an extra cue.
    /// </summary>
    [RequireComponent(typeof(LineRenderer))]
    public class PlayBoundary : MonoBehaviour
    {
        public Transform head;
        public float showWithin = 0.4f;

        readonly List<Vector3> points = new List<Vector3>();
        readonly List<XRInputSubsystem> subsystems = new List<XRInputSubsystem>();
        LineRenderer line;

        void Start()
        {
            line = GetComponent<LineRenderer>();
            line.useWorldSpace = false;
            line.loop = true;
            line.enabled = false;
            SubsystemManager.GetSubsystems(subsystems);
            foreach (var s in subsystems)
                if (s.TryGetBoundaryPoints(points) && points.Count > 2) break;
            line.positionCount = points.Count;
            for (int i = 0; i < points.Count; i++) line.SetPosition(i, points[i]);
        }

        // Parented to the rig origin, so tracking space points line up.
        void LateUpdate()
        {
            if (head == null || points.Count < 3) return;
            Vector3 p = head.localPosition;
            float nearest = float.MaxValue;
            for (int i = 0; i < points.Count; i++)
            {
                Vector3 a = points[i], b = points[(i + 1) % points.Count];
                Vector2 ab = new Vector2(b.x - a.x, b.z - a.z), ap = new Vector2(p.x - a.x, p.z - a.z);
                float t = Mathf.Clamp01(Vector2.Dot(ap, ab) / Mathf.Max(ab.sqrMagnitude, 1e-4f));
                nearest = Mathf.Min(nearest, (ap - ab * t).magnitude);
            }
            line.enabled = nearest < showWithin;
        }
    }
}
