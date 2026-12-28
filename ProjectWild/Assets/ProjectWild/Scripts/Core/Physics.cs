using UnityEngine;

namespace ProjectWild.Core
{
    public enum SurfaceKind { Normal, Slide, Bouncy, NoGrip }

    public struct SurfaceInfo
    {
        public SurfaceKind kind;
        public bool climbable;
        public float bounceMultiplier;
        public static SurfaceInfo Default => new SurfaceInfo { kind = SurfaceKind.Normal, bounceMultiplier = 1f };
    }

    public struct CastHit
    {
        public float distance;
        public Vector3 point;
        public Vector3 normal;
        public SurfaceInfo surface;
    }

    /// <summary>A rope or vine that a hand can hang from.</summary>
    public struct SwingInfo
    {
        public Vector3 pivot;
        public float length;
    }

    /// <summary>Everything the movement engine needs to know about the world.</summary>
    public interface ICollisionWorld
    {
        /// <summary>Sweeps a capsule (a == b gives a sphere). False when the path is clear.</summary>
        bool Cast(Vector3 a, Vector3 b, float radius, Vector3 direction, float distance, out CastHit hit);
        /// <summary>Smallest translation that takes the capsule out of any overlap.</summary>
        bool Depenetrate(Vector3 a, Vector3 b, float radius, out Vector3 push);
        /// <summary>Closest climbable surface within reach of a point.</summary>
        bool FindGrip(Vector3 point, float reach, out CastHit hit);
        bool FindSwing(Vector3 point, float reach, out SwingInfo swing);
    }
}
