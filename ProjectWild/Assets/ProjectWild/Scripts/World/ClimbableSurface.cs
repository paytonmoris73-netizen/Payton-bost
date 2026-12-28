using ProjectWild.Core;
using UnityEngine;

namespace ProjectWild.World
{
    /// <summary>Describes how hands and bodies interact with the colliders on this object.</summary>
    public class ClimbableSurface : MonoBehaviour
    {
        public SurfaceKind kind = SurfaceKind.Normal;
        public bool climbable = true;
        [Min(0f)] public float bounceMultiplier = 1f;

        public SurfaceInfo Info => new SurfaceInfo { kind = kind, climbable = climbable, bounceMultiplier = bounceMultiplier };
    }
}
