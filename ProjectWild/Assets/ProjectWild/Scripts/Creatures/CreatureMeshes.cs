using System.Collections.Generic;
using UnityEngine;

namespace ProjectWild.Creatures
{
    /// <summary>Small procedural mesh library used for creatures and scenery.</summary>
    public static class CreatureMeshes
    {
        /// <summary>Surface of revolution through (radius, height) rings, with faceted or smooth shading.</summary>
        public static Mesh Lathe(float[] radius, float[] height, int sides, Color bottom, Color top, float wobble = 0f, int seed = 0)
        {
            var random = new System.Random(seed);
            int rings = radius.Length;
            var vertices = new List<Vector3>(rings * (sides + 1) + 2);
            var colors = new List<Color>(vertices.Capacity);
            var triangles = new List<int>(rings * sides * 6);
            var jitter = new float[sides];
            float low = height[0], high = height[rings - 1];
            for (int r = 0; r < rings; r++)
            {
                for (int s = 0; s < sides; s++) jitter[s] = 1f + ((float)random.NextDouble() * 2f - 1f) * wobble;
                for (int s = 0; s <= sides; s++)
                {
                    float a = s * Mathf.PI * 2f / sides;
                    float rr = radius[r] * jitter[s % sides];
                    vertices.Add(new Vector3(Mathf.Cos(a) * rr, height[r], Mathf.Sin(a) * rr));
                    colors.Add(Color.Lerp(bottom, top, Mathf.InverseLerp(low, high, height[r])));
                }
            }
            int stride = sides + 1;
            for (int r = 0; r < rings - 1; r++)
                for (int s = 0; s < sides; s++)
                {
                    int i = r * stride + s;
                    triangles.Add(i); triangles.Add(i + stride); triangles.Add(i + 1);
                    triangles.Add(i + 1); triangles.Add(i + stride); triangles.Add(i + stride + 1);
                }
            // Caps.
            for (int cap = 0; cap < 2; cap++)
            {
                int ring = cap == 0 ? 0 : rings - 1;
                int centre = vertices.Count;
                vertices.Add(new Vector3(0f, height[ring], 0f));
                colors.Add(cap == 0 ? bottom : top);
                for (int s = 0; s < sides; s++)
                {
                    int i = ring * stride + s;
                    triangles.Add(centre);
                    triangles.Add(cap == 0 ? i : i + 1);
                    triangles.Add(cap == 0 ? i + 1 : i);
                }
            }
            var mesh = new Mesh { name = "Lathe" };
            mesh.SetVertices(vertices);
            mesh.SetColors(colors);
            mesh.SetTriangles(triangles, 0);
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            return mesh;
        }

        /// <summary>Unit diameter ball; scale the transform to shape it.</summary>
        public static Mesh Ball(int sides = 16, int rings = 10)
        {
            var radius = new float[rings + 1];
            var height = new float[rings + 1];
            for (int i = 0; i <= rings; i++)
            {
                float a = Mathf.PI * i / rings - Mathf.PI * 0.5f;
                radius[i] = Mathf.Cos(a) * 0.5f;
                height[i] = Mathf.Sin(a) * 0.5f;
            }
            return Lathe(radius, height, sides, Color.white, Color.white);
        }

        /// <summary>Unit tall pointed petal with its base at the origin.</summary>
        public static Mesh Petal(float width, float sharpness)
        {
            float[] r = { width * 0.25f, width * 0.5f, width * (1f - sharpness) * 0.5f, 0.001f };
            float[] h = { 0f, 0.3f, 0.7f, 1f };
            return Lathe(r, h, 10, Color.white, Color.white);
        }
    }
}
