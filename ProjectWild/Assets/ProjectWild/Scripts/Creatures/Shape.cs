using System;
using System.Collections.Generic;
using UnityEngine;

namespace ProjectWild.Creatures
{
    /// <summary>
    /// Vertex coloured mesh data. Many small details are merged into one Shape, so they cost one draw call.
    /// Colours are written in linear space; alpha is the wind sway weight.
    /// </summary>
    public class Shape
    {
        public readonly List<Vector3> V = new List<Vector3>();
        public readonly List<Color> C = new List<Color>();
        public readonly List<int> T = new List<int>();

        public bool Empty => T.Count == 0;

        /// <summary>sRGB hex (#RRGGBB) to the linear colour vertex data needs.</summary>
        public static Color Hex(string hex)
        {
            float Channel(int i) => Convert.ToInt32(hex.Substring(i, 2), 16) / 255f;
            return new Color(Channel(1), Channel(3), Channel(5)).linear;
        }

        public void Triangle(Vector3 a, Vector3 b, Vector3 c, Color colour)
        {
            int i = V.Count;
            V.Add(a); V.Add(b); V.Add(c);
            C.Add(colour); C.Add(colour); C.Add(colour);
            T.Add(i); T.Add(i + 1); T.Add(i + 2);
        }

        public void Add(Shape s, Vector3 position, Quaternion rotation, Vector3 scale, Color tint)
        {
            int start = V.Count;
            for (int i = 0; i < s.V.Count; i++)
            {
                V.Add(position + rotation * Vector3.Scale(scale, s.V[i]));
                C.Add(new Color(s.C[i].r * tint.r, s.C[i].g * tint.g, s.C[i].b * tint.b, s.C[i].a * tint.a));
            }
            for (int i = 0; i < s.T.Count; i++) T.Add(start + s.T[i]);
        }

        public void Add(Shape s, Vector3 position, Vector3 scale, Color tint) =>
            Add(s, position, Quaternion.identity, scale, tint);

        /// <summary>Recolours by position, for stripes, bellies, moss tops and gradients.</summary>
        public Shape Paint(Func<Vector3, Color> colour)
        {
            for (int i = 0; i < V.Count; i++) C[i] = colour(V[i]);
            return this;
        }

        /// <summary>Gives every triangle its own corners: crisp, faceted shading.</summary>
        public Shape Faceted()
        {
            var flat = new Shape();
            for (int i = 0; i < T.Count; i++)
            {
                flat.V.Add(V[T[i]]);
                flat.C.Add(C[T[i]]);
                flat.T.Add(i);
            }
            return flat;
        }

        public Mesh ToMesh(string name)
        {
            var mesh = new Mesh { name = name };
            if (V.Count > 65000) mesh.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
            mesh.SetVertices(V);
            mesh.SetColors(C);
            mesh.SetTriangles(T, 0);
            mesh.RecalculateNormals();
            mesh.RecalculateBounds();
            return mesh;
        }

        /// <summary>Surface of revolution through (radius, height) rings, optionally lumpy.</summary>
        public static Shape Lathe(float[] radius, float[] height, int sides, float wobble = 0f, int seed = 0)
        {
            var random = new System.Random(seed);
            var s = new Shape();
            int rings = radius.Length;
            var jitter = new float[sides];
            for (int r = 0; r < rings; r++)
            {
                for (int i = 0; i < sides; i++) jitter[i] = 1f + ((float)random.NextDouble() * 2f - 1f) * wobble;
                for (int i = 0; i <= sides; i++)
                {
                    float a = i * Mathf.PI * 2f / sides;
                    float rr = radius[r] * jitter[i % sides];
                    s.V.Add(new Vector3(Mathf.Cos(a) * rr, height[r], Mathf.Sin(a) * rr));
                    s.C.Add(Color.white);
                }
            }
            s.Stitch(rings, sides);
            for (int cap = 0; cap < 2; cap++)
            {
                int ring = cap == 0 ? 0 : rings - 1;
                int centre = s.V.Count;
                s.V.Add(new Vector3(0f, height[ring], 0f));
                s.C.Add(Color.white);
                for (int i = 0; i < sides; i++)
                {
                    int k = ring * (sides + 1) + i;
                    s.T.Add(centre);
                    s.T.Add(cap == 0 ? k : k + 1);
                    s.T.Add(cap == 0 ? k + 1 : k);
                }
            }
            return s;
        }

        /// <summary>Unit diameter ball.</summary>
        public static Shape Ball(int sides = 16, int rings = 10, float wobble = 0f, int seed = 0)
        {
            var radius = new float[rings + 1];
            var height = new float[rings + 1];
            for (int i = 0; i <= rings; i++)
            {
                float a = Mathf.PI * i / rings - Mathf.PI * 0.5f;
                radius[i] = Mathf.Cos(a) * 0.5f;
                height[i] = Mathf.Sin(a) * 0.5f;
            }
            return Lathe(radius, height, sides, wobble, seed);
        }

        /// <summary>A round tube along a path, with a radius per point: limbs, horns, roots, cracks.</summary>
        public static Shape Tube(Vector3[] path, float[] radius, int sides = 6)
        {
            var s = new Shape();
            for (int r = 0; r < path.Length; r++)
            {
                Vector3 t = (path[Mathf.Min(r + 1, path.Length - 1)] - path[Mathf.Max(r - 1, 0)]).normalized;
                Vector3 u = Vector3.Cross(t, Mathf.Abs(t.z) < 0.9f ? Vector3.forward : Vector3.up).normalized;
                Vector3 w = Vector3.Cross(u, t);
                for (int i = 0; i <= sides; i++)
                {
                    float a = i * Mathf.PI * 2f / sides;
                    s.V.Add(path[r] + (u * Mathf.Cos(a) + w * Mathf.Sin(a)) * radius[r]);
                    s.C.Add(Color.white);
                }
            }
            s.Stitch(path.Length, sides);
            return s;
        }

        /// <summary>
        /// A box with rounded edges: the Minkowski sum of a box and a small sphere.
        /// Hard cube edges are what make a scene look blocky; a few centimetres of bevel catch the light instead.
        /// </summary>
        public static Shape RoundBox(Vector3 size, float bevel, int sides = 12, int rings = 8)
        {
            bevel = Mathf.Min(bevel, Mathf.Min(size.x, Mathf.Min(size.y, size.z)) * 0.3f);
            var inner = new Vector3(Mathf.Max(size.x * 0.5f - bevel, 0f), Mathf.Max(size.y * 0.5f - bevel, 0f),
                Mathf.Max(size.z * 0.5f - bevel, 0f));
            var s = Ball(sides, rings);
            for (int i = 0; i < s.V.Count; i++)
            {
                Vector3 n = s.V[i].normalized;
                s.V[i] = new Vector3(Mathf.Sign(n.x) * inner.x, Mathf.Sign(n.y) * inner.y, Mathf.Sign(n.z) * inner.z) + n * bevel;
            }
            return s;
        }

        /// <summary>A two sided leaf lying in the XY plane, stem at the origin, tip at +Y, unit long.</summary>
        public static Shape Leaf()
        {
            var s = new Shape();
            Vector3 stem = Vector3.zero, left = new Vector3(-0.34f, 0.45f, 0f), right = new Vector3(0.34f, 0.45f, 0f);
            Vector3 tip = new Vector3(0f, 1f, 0.12f), rib = new Vector3(0f, 0.5f, 0.16f);
            Color dark = new Color(0.75f, 0.75f, 0.75f), light = Color.white;
            Vector3[] rim = { stem, left, tip, right };
            for (int i = 0; i < 4; i++)
            {
                s.Triangle(rib, rim[i], rim[(i + 1) % 4], i < 2 ? light : dark);
                s.Triangle(rib, rim[(i + 1) % 4], rim[i], dark);
            }
            return s;
        }

        void Stitch(int rings, int sides)
        {
            int stride = sides + 1;
            for (int r = 0; r < rings - 1; r++)
                for (int i = 0; i < sides; i++)
                {
                    int k = r * stride + i;
                    T.Add(k); T.Add(k + stride); T.Add(k + 1);
                    T.Add(k + 1); T.Add(k + stride); T.Add(k + stride + 1);
                }
        }
    }
}
