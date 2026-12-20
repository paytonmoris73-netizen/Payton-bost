using UnityEngine;

namespace FlipWorld.Core
{
    public enum GravityAxis
    {
        Down,
        Up,
        Left,
        Right,
        Forward,
        Back
    }

    public static class GravityDirectionHelper
    {
        public static Vector3 ToVector(GravityAxis axis)
        {
            return axis switch
            {
                GravityAxis.Down => Vector3.down,
                GravityAxis.Up => Vector3.up,
                GravityAxis.Left => Vector3.left,
                GravityAxis.Right => Vector3.right,
                GravityAxis.Forward => Vector3.forward,
                GravityAxis.Back => Vector3.back,
                _ => Vector3.down
            };
        }

        public static Quaternion ToOrientation(GravityAxis axis)
        {
            Vector3 up = -ToVector(axis);
            return Quaternion.FromToRotation(Vector3.up, up);
        }

        public static GravityAxis FromSurfaceNormal(Vector3 normal)
        {
            float maxDot = float.MinValue;
            GravityAxis best = GravityAxis.Down;

            GravityAxis[] all = {
                GravityAxis.Down, GravityAxis.Up,
                GravityAxis.Left, GravityAxis.Right,
                GravityAxis.Forward, GravityAxis.Back
            };

            foreach (var axis in all)
            {
                Vector3 up = -ToVector(axis);
                float dot = Vector3.Dot(normal, up);
                if (dot > maxDot)
                {
                    maxDot = dot;
                    best = axis;
                }
            }

            return best;
        }
    }
}
