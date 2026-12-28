using System;
using UnityEngine;

namespace ProjectWild.Core
{
    public static class Ballistics
    {
        /// <summary>Velocity that carries a body from one point to another over an arc of the given clearance.</summary>
        public static Vector3 Solve(Vector3 from, Vector3 to, float arc, float gravity, float drag)
        {
            float apex = Math.Max(from.y, to.y) + Math.Max(0.1f, arc);
            float up = (float)Math.Sqrt(2f * gravity * (apex - from.y));
            float time = up / gravity + (float)Math.Sqrt(2f * (apex - to.y) / gravity);
            Vector3 velocity = (to - from) / time;
            // First order compensation for air drag.
            return new Vector3(velocity.x, up, velocity.z) * (1f + drag * time * 0.5f);
        }
    }
}
