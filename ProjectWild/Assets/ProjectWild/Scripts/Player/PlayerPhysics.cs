using System.Collections.Generic;
using ProjectWild.Core;
using ProjectWild.World;
using UnityEngine;

namespace ProjectWild.Player
{
    /// <summary>PhysX implementation of the movement engine's world queries. Allocation free after warm up.</summary>
    public class PlayerPhysics : MonoBehaviour, ICollisionWorld
    {
        [Tooltip("Layers hands and body collide with.")]
        public LayerMask solidLayers = ~0;

        readonly RaycastHit[] hits = new RaycastHit[16];
        readonly Collider[] overlaps = new Collider[16];
        readonly Dictionary<Collider, ClimbableSurface> surfaces = new Dictionary<Collider, ClimbableSurface>(256);
        CapsuleCollider probe;

        void Awake()
        {
            // Disabled collider used only as the shape argument of ComputePenetration.
            var go = new GameObject("PenetrationProbe") { layer = 2 };
            go.transform.SetParent(transform, false);
            probe = go.AddComponent<CapsuleCollider>();
            probe.isTrigger = true;
        }

        SurfaceInfo SurfaceOf(Collider c)
        {
            if (!surfaces.TryGetValue(c, out ClimbableSurface s))
                surfaces[c] = s = c.GetComponentInParent<ClimbableSurface>();
            return s != null ? s.Info : SurfaceInfo.Default;
        }

        public bool Cast(Vector3 a, Vector3 b, float radius, Vector3 direction, float distance, out CastHit hit)
        {
            int n = Physics.CapsuleCastNonAlloc(a, b, radius, direction, hits, distance, solidLayers,
                QueryTriggerInteraction.Ignore);
            int best = -1;
            for (int i = 0; i < n; i++)
            {
                // Distance 0 means "already overlapping"; Depenetrate deals with those.
                if (hits[i].distance <= 0f) continue;
                if (best < 0 || hits[i].distance < hits[best].distance) best = i;
            }
            if (best < 0) { hit = default; return false; }
            hit = new CastHit
            {
                distance = hits[best].distance,
                point = hits[best].point,
                normal = hits[best].normal,
                surface = SurfaceOf(hits[best].collider)
            };
            return true;
        }

        public bool Depenetrate(Vector3 a, Vector3 b, float radius, out Vector3 push)
        {
            push = Vector3.zero;
            Vector3 diff = a - b;
            float height = diff.magnitude + radius * 2f;
            Quaternion rotation = diff.sqrMagnitude < 1e-8f ? Quaternion.identity : Quaternion.FromToRotation(Vector3.up, diff);
            probe.radius = radius;
            probe.height = height;
            probe.direction = 1; // Y axis
            // Multiple passes: pushing out of one collider can push into another.
            for (int pass = 0; pass < 3; pass++)
            {
                int n = Physics.OverlapCapsuleNonAlloc(a + push, b + push, radius, overlaps, solidLayers, QueryTriggerInteraction.Ignore);
                if (n == 0) break;
                Vector3 centre = (a + b) * 0.5f + push;
                Vector3 passPush = Vector3.zero;
                for (int i = 0; i < n; i++)
                {
                    Collider other = overlaps[i];
                    if (other == probe) continue;
                    if (Physics.ComputePenetration(probe, centre + passPush, rotation, other, other.transform.position,
                            other.transform.rotation, out Vector3 direction, out float distance))
                        passPush += direction * (distance + 0.001f);
                }
                if (passPush.sqrMagnitude < 1e-10f) break;
                push += passPush;
            }
            return push.sqrMagnitude > 1e-10f;
        }

        public bool FindGrip(Vector3 point, float reach, out CastHit hit)
        {
            hit = default;
            int n = Physics.OverlapSphereNonAlloc(point, reach, overlaps, solidLayers, QueryTriggerInteraction.Ignore);
            for (int i = 0; i < n; i++)
            {
                SurfaceInfo info = SurfaceOf(overlaps[i]);
                if (!info.climbable) continue;
                hit = new CastHit { point = point, normal = Vector3.up, surface = info };
                return true;
            }
            return false;
        }

        public bool FindSwing(Vector3 point, float reach, out SwingInfo swing)
        {
            int n = Physics.OverlapSphereNonAlloc(point, reach, overlaps, ~0, QueryTriggerInteraction.Collide);
            for (int i = 0; i < n; i++)
            {
                if (overlaps[i].TryGetComponent(out SwingAnchor anchor))
                {
                    swing = anchor.Info;
                    return true;
                }
            }
            swing = default;
            return false;
        }
    }
}
