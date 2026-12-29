using System;
using System.Collections.Generic;
using ProjectWild.Core;
using ProjectWild.Creatures;
using ProjectWild.World;
using UnityEditor;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>
    /// The look of the maps. Small decoration has no collision and is merged by material and area,
    /// which keeps draw calls low and lets off screen areas be culled.
    /// </summary>
    public partial class LevelKit
    {
        const float Area = 18f;

        /// <summary>Switches the shared scenery (ground, sky, cliffs) to the Frostfall palette.</summary>
        public bool Winter;

        Vector3 groundCentre;
        Vector3[] trails = new Vector3[0];
        bool hasGround;

        readonly Dictionary<(Material, int, int), Shape> decor = new Dictionary<(Material, int, int), Shape>();
        Material paint, foliage, shine, falls, sky, far;
        int meshCount;

        Material Paint => paint != null ? paint : paint = ProjectBuilder.Stylized("Paint", "#FFFFFF", 0f, 0.12f);
        Material Foliage => foliage != null ? foliage : foliage = ProjectBuilder.Stylized("Foliage", "#FFFFFF", 0f, 0.12f, sway: 0.05f);
        Material Shine => shine != null ? shine : shine = ProjectBuilder.Stylized("Shine", "#FFFFFF", 0.95f, 0f);
        Material Falls => falls != null ? falls : falls = ProjectBuilder.Stylized("Falls", "#FFFFFF", 0.7f, 0.2f, flow: 0.45f);
        Material Sky => sky != null ? sky : sky = ProjectBuilder.Stylized("Sky", "#FFFFFF", 1f, 0f, fog: 0f);
        Material Far => far != null ? far : far = ProjectBuilder.Stylized("Far", "#FFFFFF", 0.15f, 0f, fog: 0.55f);

        static Color Hex(string h) => Shape.Hex(h);
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);

        static float Hash(int x, int y) => Mathf.Repeat(Mathf.Sin(x * 127.1f + y * 311.7f) * 43758.547f, 1f);

        /// <summary>Smooth value noise, 0..1.</summary>
        static float Noise(float x, float y)
        {
            int ix = Mathf.FloorToInt(x), iy = Mathf.FloorToInt(y);
            float fx = x - ix, fy = y - iy;
            fx = fx * fx * (3f - 2f * fx);
            fy = fy * fy * (3f - 2f * fy);
            return Mathf.Lerp(Mathf.Lerp(Hash(ix, iy), Hash(ix + 1, iy), fx), Mathf.Lerp(Hash(ix, iy + 1), Hash(ix + 1, iy + 1), fx), fy);
        }

        Shape Bucket(Material material, Vector3 at)
        {
            var key = (material, Mathf.FloorToInt(at.x / Area), Mathf.FloorToInt(at.z / Area));
            if (!decor.TryGetValue(key, out Shape shape)) decor[key] = shape = new Shape();
            return shape;
        }

        void Put(Material material, Shape shape, Vector3 position, Quaternion rotation, Vector3 scale, Color tint) =>
            Bucket(material, position).Add(shape, position, rotation, scale, tint);

        GameObject Place(string label, Shape shape, Material material, Vector3 position) =>
            Visual(label, ProjectBuilder.SaveMesh(shape.ToMesh(label), name + "_" + label + meshCount++), material,
                position, Quaternion.identity, Vector3.one);

        /// <summary>Writes the merged decoration into the scene.</summary>
        void Flush()
        {
            foreach (var pair in decor) Place("Decor", pair.Value, pair.Key.Item1, Vector3.zero);
            decor.Clear();
        }

        /// <summary>Flat walkable ground with painted grass, dirt patches and optional trails.</summary>
        public void Ground(Vector3 centre, float width, float depth, params Vector3[] trailEnds)
        {
            var solid = new GameObject("Ground");
            solid.transform.SetParent(World, false);
            solid.transform.position = centre + Vector3.down * 0.5f;
            solid.AddComponent<BoxCollider>().size = V(width, 1f, depth);
            Surface(solid, SurfaceKind.Normal, false);

            groundCentre = centre;
            trails = trailEnds;
            hasGround = true;
            const float step = 1.2f;
            int nx = Mathf.CeilToInt(width / step), nz = Mathf.CeilToInt(depth / step);
            var shape = new Shape();
            for (int i = 0; i <= nx; i++)
                for (int k = 0; k <= nz; k++)
                {
                    var p = V(centre.x - width / 2f + width * i / nx, centre.y, centre.z - depth / 2f + depth * k / nz);
                    shape.V.Add(p);
                    shape.C.Add(GroundColour(p));
                }
            for (int i = 0; i < nx; i++)
                for (int k = 0; k < nz; k++)
                {
                    int a = i * (nz + 1) + k, b = a + nz + 1;
                    shape.T.Add(a); shape.T.Add(a + 1); shape.T.Add(b + 1);
                    shape.T.Add(a); shape.T.Add(b + 1); shape.T.Add(b);
                }
            Place("Turf", shape, Paint, Vector3.zero);
        }

        /// <summary>The ground's colour at a point, so decals and shadows can blend into it exactly.</summary>
        public Color GroundColour(Vector3 p)
        {
            Color deep = Winter ? Hex("#AFC2DC") : Hex("#4A7B42");
            Color lush = Winter ? Hex("#E8EFF8") : Hex("#79A854");
            Color dry = Winter ? Hex("#FFFFFF") : Hex("#A3AC63");
            Color worn = Winter ? Hex("#9FB3CE") : Hex("#96785A");
            Color c = Color.Lerp(deep, lush, Noise(p.x * 0.17f, p.z * 0.17f) * 1.3f);
            c = Color.Lerp(c, dry, Mathf.Clamp01((Noise(p.x * 0.09f + 7f, p.z * 0.09f) - 0.55f) * 3f));
            foreach (var end in trails) c = Color.Lerp(c, worn, Mathf.Clamp01(1.7f - FromTrail(p, end) * 1.1f));
            return c;
        }

        /// <summary>
        /// A soft contact shadow painted onto the ground: dark under the object, fading to the exact ground
        /// colour at the rim so the disc has no visible edge. Nothing grounds an object like a shadow.
        /// </summary>
        public void Shadow(Vector3 at, float radius, float strength = 0.45f)
        {
            if (!hasGround || Mathf.Abs(at.y - groundCentre.y) > 0.6f) return;
            const int sides = 18;
            var shape = new Shape();
            Vector3 centre = new Vector3(at.x, groundCentre.y + 0.006f, at.z);
            Color middle = GroundColour(centre) * (1f - strength);
            for (int i = 0; i < sides; i++)
            {
                float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
                Vector3 p0 = centre + V(Mathf.Cos(a0), 0f, Mathf.Sin(a0)) * radius;
                Vector3 p1 = centre + V(Mathf.Cos(a1), 0f, Mathf.Sin(a1)) * radius;
                Vector3 m0 = centre + (p0 - centre) * 0.55f, m1 = centre + (p1 - centre) * 0.55f;
                Color c0 = Color.Lerp(middle, GroundColour(p0), 0.45f), c1 = Color.Lerp(middle, GroundColour(p1), 0.45f);
                shape.Triangle(centre, m1, m0, middle);
                shape.C[shape.C.Count - 2] = c1;
                shape.C[shape.C.Count - 1] = c0;
                shape.Triangle(m0, m1, p1, c0);
                shape.C[shape.C.Count - 2] = c1;
                shape.C[shape.C.Count - 1] = GroundColour(p1);
                shape.Triangle(m0, p1, p0, c0);
                shape.C[shape.C.Count - 2] = GroundColour(p1);
                shape.C[shape.C.Count - 1] = GroundColour(p0);
            }
            Bucket(Paint, centre).Add(shape, Vector3.zero, Vector3.one, Color.white);
        }

        static float FromTrail(Vector3 p, Vector3 end)
        {
            var a = new Vector3(end.x, 0f, end.z);
            var q = new Vector3(p.x, 0f, p.z);
            float t = Mathf.Clamp01(Vector3.Dot(q, a) / Mathf.Max(a.sqrMagnitude, 0.01f));
            return (q - a * t).magnitude + (Noise(p.x, p.z) - 0.5f) * 0.8f;
        }

        /// <summary>Grass, flowers, ferns and glowing mushrooms inside a rectangle.</summary>
        public void Plants(Vector3 centre, float width, float depth, int grass, int seed)
        {
            var random = new System.Random(seed);
            float Next(float a, float b) => a + (float)random.NextDouble() * (b - a);
            Vector3 Spot() => centre + V(Next(-width / 2f, width / 2f), 0f, Next(-depth / 2f, depth / 2f));

            var tuft = new Shape();
            for (int i = 0; i < 5; i++)
            {
                float a = i * 1.26f;
                var side = V(Mathf.Cos(a), 0f, Mathf.Sin(a));
                var across = V(-side.z, 0f, side.x) * 0.12f;
                var tip = side * 0.45f + Vector3.up * (0.75f + (i % 3) * 0.12f);
                tuft.Triangle(side * 0.1f - across, tip, side * 0.1f + across, Color.white);
                tuft.Triangle(side * 0.1f + across, tip, side * 0.1f - across, Color.white);
            }
            // Alpha is the sway weight: roots stay put, tips move.
            tuft.Paint(v => new Color(0.55f + v.y * 0.6f, 0.55f + v.y * 0.6f, 0.55f + v.y * 0.6f, v.y));
            Color[] greens = { Hex("#5E8F43"), Hex("#7CA94C"), Hex("#4E8249") };
            for (int i = 0; i < grass; i++)
                Put(Foliage, tuft, Spot(), Quaternion.Euler(0f, Next(0f, 360f), 0f), Vector3.one * Next(0.12f, 0.24f), greens[i % 3]);

            var leaf = Shape.Leaf();
            var petal = Shape.Lathe(new[] { 0.5f, 0.3f }, new[] { -0.3f, 0.4f }, 5);
            Color[] blooms = { Hex("#E9709F"), Hex("#E8C055"), Hex("#8E7FD4"), Hex("#E08457"), Hex("#7FD2E6") };
            for (int i = 0; i < grass / 30; i++) // flower patches
            {
                Vector3 at = Spot();
                for (int k = 0; k < 4; k++)
                {
                    Vector3 p = at + V(Next(-0.35f, 0.35f), Next(0.08f, 0.2f), Next(-0.35f, 0.35f));
                    Put(Paint, petal, p, Quaternion.identity, V(0.09f, 0.04f, 0.09f), blooms[i % blooms.Length]);
                    Put(Shine, petal, p + Vector3.up * 0.022f, Quaternion.identity, Vector3.one * 0.035f, Hex("#FFF3B0"));
                }
            }
            for (int i = 0; i < grass / 55; i++) // ferns
            {
                Vector3 at = Spot();
                float size = Next(0.3f, 0.55f);
                if (at.x * at.x + at.z * at.z < 36f) continue;
                for (int k = 0; k < 8; k++)
                    Put(Paint, leaf, at, Quaternion.Euler(0f, k * 45f + Next(-12f, 12f), 0f) * Quaternion.Euler(Next(48f, 75f), 0f, 0f),
                        V(size * 0.55f, size, size), greens[(i + k) % 3]);
            }
            var cap = Shape.Lathe(new[] { 0.5f, 0.42f, 0.22f, 0.01f }, new[] { 0f, 0.22f, 0.38f, 0.44f }, 10);
            var stem = Shape.Lathe(new[] { 0.11f, 0.08f }, new[] { 0f, 1f }, 6);
            for (int i = 0; i < grass / 90; i++)
            {
                Vector3 at = Spot();
                Color tone = blooms[(i * 2 + 2) % blooms.Length];
                for (int k = 0; k < 3; k++)
                {
                    Vector3 p = at + V(Next(-0.3f, 0.3f), 0f, Next(-0.3f, 0.3f));
                    float h = Next(0.1f, 0.3f);
                    Put(Paint, stem, p, Quaternion.identity, V(h * 0.8f, h, h * 0.8f), Hex("#EFE3C8"));
                    Put(Shine, cap, p + Vector3.up * h * 0.9f, Quaternion.identity, Vector3.one * h * 0.9f, tone);
                }
            }
        }

        /// <summary>Layered rock face with ledges, grass on the rim and trees beyond. Collides as it looks.</summary>
        public void Cliff(float yaw, float half, float distance, float height, int seed)
        {
            var turn = Quaternion.Euler(0f, yaw, 0f);
            Color[] strata = Winter
                ? new[] { Hex("#6E7C93"), Hex("#59657D"), Hex("#7C8AA0"), Hex("#4E5A70") }
                : new[] { Hex("#8E8A8A"), Hex("#A1958A"), Hex("#88908F"), Hex("#AC9E8C") };
            Color mossy = Winter ? Hex("#EAF1FA") : Hex("#5B8544");
            const int columns = 44, rows = 18;

            float Depth(int i, int j)
            {
                float u = -half + 2f * half * i / columns, v = height * j / rows;
                float ledge = Mathf.Repeat(v * 0.42f + Noise(u * 0.12f, seed) * 0.8f, 1f);
                float bulge = Noise(u * 0.23f + seed, v * 0.17f) * 1.6f + Noise(u * 0.7f, v * 0.6f + seed) * 0.45f;
                return distance - bulge - ledge * 0.55f + (j == rows ? 0.3f : 0f);
            }
            Vector3 Point(int i, int j) => turn * V(-half + 2f * half * i / columns, height * j / rows, Depth(i, j));

            var rock = new Shape();
            for (int i = 0; i < columns; i++)
                for (int j = 0; j < rows; j++)
                {
                    Vector3 a = Point(i, j), b = Point(i, j + 1), c = Point(i + 1, j + 1), d = Point(i + 1, j);
                    int band = Mathf.FloorToInt(height * j / rows * 0.42f + Noise((-half + 2f * half * i / columns) * 0.12f, seed) * 0.8f);
                    Color colour = strata[(band + seed) % strata.Length] * (0.85f + Hash(i + seed, j) * 0.3f);
                    bool shelf = Depth(i, j + 1) - Depth(i, j) > 0.45f && Noise(i * 0.3f, j + seed) > 0.4f;
                    if (shelf || (j > rows - 3 && Hash(j, i) > 0.4f)) colour = mossy * (0.85f + Hash(i, j) * 0.3f);
                    rock.Triangle(a, b, c, colour);
                    rock.Triangle(a, c, d, colour);
                }
            var wall = Place("Cliff", rock, Paint, Vector3.zero);
            wall.AddComponent<MeshCollider>().sharedMesh = wall.GetComponent<MeshFilter>().sharedMesh;
            Surface(wall, SurfaceKind.Normal, false);

            var leaf = Shape.Leaf();
            var ball = Shape.Ball(7, 4, 0.18f, seed).Faceted();
            var trunk = Shape.Lathe(new[] { 0.5f, 0.35f }, new[] { 0f, 1f }, 7);
            var random = new System.Random(seed * 13);
            float Next(float a, float b) => a + (float)random.NextDouble() * (b - a);
            // Grass lip and hanging creepers.
            for (int i = 0; i <= columns; i++)
            {
                Vector3 top = Point(i, rows);
                Put(Paint, ball, top + turn * V(0f, -0.1f, 0.9f), turn, V(2f * half / columns * 1.7f, 0.9f, 2.6f), mossy * Next(0.85f, 1.15f));
                if (i % 3 != 0) continue;
                float drop = Next(1.5f, 6f);
                for (float y = 0f; y < drop; y += 0.3f)
                    Put(Winter ? Snow : Foliage, leaf,
                        Point(i, rows - Mathf.FloorToInt(y / (height / rows))) + turn * V(Next(-0.15f, 0.15f), 0f, -0.2f),
                        turn * Quaternion.Euler(0f, Next(-40f, 40f), Next(140f, 220f)), Vector3.one * Next(0.25f, 0.45f),
                        Hex(Winter ? "#DCE8F6" : "#6FA838"));
            }
            for (float x = -half + 2f; x < half; x += Next(3.5f, 6f))
                FarTree(turn * V(x, height, distance + Next(1f, 4f)), Next(2f, 5f), trunk, ball, Next);
        }

        void FarTree(Vector3 at, float h, Shape trunk, Shape ball, Func<float, float, float> next)
        {
            Put(Far, trunk, at, Quaternion.identity, V(1f, h, 1f), Hex(Winter ? "#4C4239" : "#6B4A35"));
            if (Winter)
            {
                // Distant pines: stacked cones, snow on the upper tiers.
                var cone = Shape.Lathe(new[] { 1f, 0.6f, 0.01f }, new[] { 0f, 0.5f, 1f }, 7).Faceted();
                for (int k = 0; k < 3; k++)
                    Put(Far, cone, at + V(0f, h * (0.35f + k * 0.42f), 0f), Quaternion.identity,
                        V(2.3f - k * 0.6f, h * 0.75f - k * 0.1f, 2.3f - k * 0.6f), Hex(k == 2 ? "#D9E6F4" : "#2F4A46"));
                return;
            }
            for (int k = 0; k < 3; k++)
                Put(Far, ball, at + V(next(-1.2f, 1.2f), h + k * 0.7f, next(-1f, 1f)), Quaternion.identity,
                    V(next(2.6f, 4.2f), next(1.6f, 2.4f), next(2.6f, 4.2f)), Hex(k == 2 ? "#79A557" : "#4A7F52"));
        }

        /// <summary>Scenery trees beyond the play area: no collision.</summary>
        public void TreeLine(Vector3 centre, float halfWidth, float halfDepth, int count, int seed)
        {
            var random = new System.Random(seed);
            float Next(float a, float b) => a + (float)random.NextDouble() * (b - a);
            var trunk = Shape.Lathe(new[] { 0.5f, 0.35f }, new[] { 0f, 1f }, 7);
            var ball = Shape.Ball(7, 4, 0.18f, seed).Faceted();
            for (int i = 0; i < count; i++)
            {
                float a = i * Mathf.PI * 2f / count, c = Mathf.Cos(a), s = Mathf.Sin(a);
                float edge = 1f / Mathf.Max(Mathf.Abs(c) / halfWidth, Mathf.Abs(s) / halfDepth); // rectangle outline
                FarTree(centre + V(c, 0f, s) * (edge + Next(2f, 9f)), Next(2f, 6f), trunk, ball, Next);
            }
        }

        /// <summary>
        /// A falling sheet of water: a smooth vertex coloured curtain with vertical streaks, a lip that curves
        /// over the edge, mist at the foot and a pool. Walk straight through it.
        /// </summary>
        public void Waterfall(Vector3 foot, float yaw, float width, float height)
        {
            var turn = Quaternion.Euler(0f, yaw, 0f);
            Color deep = Hex("#3E9FD8"), mid = Hex("#79C9EC"), pale = Hex("#EAF8FF");
            int columns = Mathf.CeilToInt(width / 0.22f), rows = Mathf.CeilToInt(height / 0.5f);
            var sheet = new Shape();

            Vector3 Point(int i, int j)
            {
                float u = width * i / columns - width * 0.5f, t = (float)j / rows, v = height * (1f - t);
                // Narrows and leans out as it falls, and curls over the lip at the top.
                float taper = 1f - t * 0.12f;
                float lip = Mathf.Clamp01(1f - t * rows * 0.6f);
                return foot + turn * V(u * taper, v, Mathf.Sin(u * 3.1f) * 0.05f + t * t * 0.35f - lip * 0.45f);
            }
            Color Streak(int i, int j)
            {
                float t = (float)j / rows;
                // Streaks run down the fall, so the colour varies along the width, not in squares.
                float band = Noise(i * 0.55f, 0f) * 0.7f + Noise(i * 1.7f, t * 0.6f) * 0.3f;
                Color c = Color.Lerp(deep, mid, Mathf.Clamp01(band * 1.5f));
                c = Color.Lerp(c, pale, Mathf.Clamp01((band - 0.62f) * 3.4f));
                return Color.Lerp(c, pale, Mathf.Clamp01(t * 2.6f - 1.3f) + Mathf.Clamp01(0.45f - t * 4f));
            }
            for (int i = 0; i <= columns; i++)
                for (int j = 0; j <= rows; j++)
                {
                    sheet.V.Add(Point(i, j));
                    sheet.C.Add(Streak(i, j));
                }
            for (int i = 0; i < columns; i++)
                for (int j = 0; j < rows; j++)
                {
                    int p = i * (rows + 1) + j, q = p + rows + 1;
                    sheet.T.Add(p); sheet.T.Add(p + 1); sheet.T.Add(q + 1);
                    sheet.T.Add(p); sheet.T.Add(q + 1); sheet.T.Add(q);
                    sheet.T.Add(p); sheet.T.Add(q + 1); sheet.T.Add(p + 1);   // visible from behind too
                    sheet.T.Add(p); sheet.T.Add(q); sheet.T.Add(q + 1);
                }
            Place("Waterfall", sheet, Falls, Vector3.zero);

            var drop = Shape.Ball(6, 4);
            var random = new System.Random(columns);
            float Next(float a, float b) => a + (float)random.NextDouble() * (b - a);
            for (int i = 0; i < columns * 3; i++)   // mist boiling up at the foot
            {
                float t = Next(0f, 1f);
                Put(Falls, drop, foot + turn * V(Next(-0.6f, 0.6f) * width, t * t * 1.5f, Next(-0.8f, 0.5f)),
                    Quaternion.identity, Vector3.one * Next(0.12f, 0.46f) * (1.1f - t * 0.6f), pale);
            }
            var pool = Shape.Lathe(new[] { 1f, 0.98f }, new[] { 0f, 1f }, 28, 0.08f, 3);
            Put(Falls, pool, foot + turn * V(0f, 0.004f, 0.35f), turn, V(width * 0.8f, 0.012f, 2.4f), Hex("#49A9D6"));
            var stone = Shape.Ball(9, 6, 0.22f, 11).Faceted();
            for (int i = 0; i < 14; i++)
            {
                float a = i * Mathf.PI / 7f;
                Put(Paint, stone, foot + turn * V(Mathf.Cos(a) * width * 0.8f, 0f, Mathf.Sin(a) * 2.4f + 0.35f),
                    Quaternion.Euler(0f, i * 57f, 0f), V(0.55f, Next(0.22f, 0.5f), 0.5f), Hex("#787C78"));
            }
        }

        /// <summary>Gradient sky, clouds and distant peaks.</summary>
        public void Horizon()
        {
            Color zenith = Winter ? Hex("#1B4FA8") : Hex("#4E86CE");
            Color haze = Winter ? Hex("#A9CCEA") : Hex("#CBE4EC");
            Color warm = Winter ? Hex("#DCEBFB") : Hex("#FBE7CA");
            var dome = Shape.Ball(32, 18);
            for (int i = 0; i + 2 < dome.T.Count; i += 3) // seen from inside
                (dome.T[i + 1], dome.T[i + 2]) = (dome.T[i + 2], dome.T[i + 1]);
            dome.Paint(v =>
            {
                float up = v.y * 2f;
                Color c = Color.Lerp(haze, zenith, Mathf.Clamp01(up * 1.6f));
                float towardSun = Mathf.Clamp01(Vector3.Dot(v.normalized, V(0.4f, 0.25f, 0.85f).normalized));
                return Color.Lerp(c, warm, towardSun * towardSun * towardSun * Mathf.Clamp01(1f - up));
            });
            var scaled = new Shape();
            scaled.Add(dome, Vector3.zero, Vector3.one * 340f, Color.white);
            Place("SkyDome", scaled, Sky, Vector3.zero);

            // Land out to the mountains, just under the playable ground.
            var disc = new Shape();
            disc.Add(Shape.Lathe(new[] { 1f, 1f }, new[] { -1f, 0f }, 48), V(0f, -0.08f, 0f), V(160f, 0.1f, 160f),
                Hex(Winter ? "#C3D3E6" : "#4E8A45"));
            Place("FarLand", disc, Far, Vector3.zero);

            var random = new System.Random(41);
            float Next(float a, float b) => a + (float)random.NextDouble() * (b - a);
            var puff = Shape.Ball(8, 6);
            var clouds = new Shape();
            for (int i = 0; i < 16; i++)
            {
                float a = i * 0.41f + Next(0f, 0.2f), r = Next(95f, 135f);
                var at = V(Mathf.Cos(a) * r, Next(34f, 70f), Mathf.Sin(a) * r);
                for (int k = 0; k < 5; k++)
                    clouds.Add(puff, at + V(Next(-9f, 9f), Next(-1f, 2f), Next(-9f, 9f)), V(Next(9f, 18f), Next(3f, 7f), Next(9f, 18f)),
                        Hex(Winter ? "#DCE9F7" : "#F4FAFF"));
            }
            Place("Clouds", clouds, Sky, Vector3.zero);

            var peaks = new Shape();
            var peak = Shape.Lathe(new[] { 1f, 0.82f, 0.45f, 0.38f, 0.02f }, new[] { 0f, 0.3f, 0.68f, 0.9f, 1f }, 11, 0.22f, 5).Faceted();
            for (int i = 0; i < 18; i++)
            {
                float a = i * 0.349f + Next(-0.1f, 0.1f), r = Next(68f, 100f), h = Next(28f, 52f);
                var tinted = new Shape();
                tinted.Add(peak, Vector3.zero, V(Next(12f, 20f), h, Next(12f, 20f)), Color.white);
                tinted.Paint(v => v.y > h * (Winter ? 0.42f : 0.78f)
                    ? Hex(Winter ? "#EDF3FB" : "#63A24B")
                    : Color.Lerp(Hex(Winter ? "#39507A" : "#4A5F7A"), Hex(Winter ? "#6E86A8" : "#7E90A8"), v.y / h));
                peaks.Add(tinted, V(Mathf.Cos(a) * r, -2f, Mathf.Sin(a) * r), Vector3.one, Color.white);
            }
            Place("Peaks", peaks, Far, Vector3.zero);
        }

        /// <summary>Plank lines and struts that make a deck read as built, not as a slab.</summary>
        public void DeckTrim(Vector3 top, float size)
        {
            var plank = Shape.Lathe(new[] { 0.707f, 0.707f }, new[] { -0.5f, 0.5f }, 4);
            var square = new Shape();
            square.Add(plank, Vector3.zero, Quaternion.Euler(0f, 45f, 0f), Vector3.one, Color.white);
            var flat = square.Faceted();
            for (int i = 0; i < 7; i++)
                Put(Paint, flat, top + V(-size / 2f + size * (i + 0.5f) / 7f, 0.004f, 0f), Quaternion.identity,
                    V(size / 7f * 0.9f, 0.012f, size * 0.98f), Hex(i % 2 == 0 ? "#C48C52" : "#A87442"));
            for (int x = -1; x <= 1; x += 2)
                for (int z = -1; z <= 1; z += 2)
                {
                    Vector3 corner = top + V(x * size * 0.45f, -0.3f, z * size * 0.45f);
                    Put(Paint, Shape.Tube(new[] { Vector3.zero, V(-x * size * 0.3f, -1.1f, -z * size * 0.3f) }, new[] { 0.1f, 0.08f }),
                        corner, Quaternion.identity, Vector3.one, Hex("#6E4A2C"));
                }
        }

        /// <summary>
        /// Wraps a climbable block in a displaced rock shell. The collider stays the plain box, and the shell
        /// never strays more than about 12 cm from it, so what you grab is what you see.
        /// </summary>
        public void RockFace(Vector3 centre, Vector3 size, int seed)
        {
            var half = size * 0.5f;
            var rock = new Shape();
            Color[] strata = Winter
                ? new[] { Hex("#4F5C70"), Hex("#64718A"), Hex("#44506A"), Hex("#75849C") }
                : new[] { Hex("#6E6A64"), Hex("#8D8176"), Hex("#7C8184"), Hex("#A1927C") };
            const int columns = 14, rows = 16;

            for (int side = 0; side < 4; side++)
            {
                // Each wall is its own grid of quads, pushed out along that wall's normal.
                var n = side switch
                {
                    0 => new Vector3(0f, 0f, 1f), 1 => new Vector3(1f, 0f, 0f),
                    2 => new Vector3(0f, 0f, -1f), _ => new Vector3(-1f, 0f, 0f)
                };
                var across = new Vector3(-n.z, 0f, n.x);
                float reach = Mathf.Abs(Vector3.Dot(n, half)), width = Mathf.Abs(Vector3.Dot(across, half));

                float Push(float u, float v)
                {
                    float band = Mathf.Repeat(v * 1.3f + Noise(u * 0.5f + side * 3f, seed) * 0.8f, 1f);
                    float ledge = band < 0.4f ? 0.42f : 0.06f;
                    float grain = (Noise(u * 1.7f + seed, v * 1.6f + side * 7f) - 0.5f) * 0.5f;
                    // Fades to nothing at the corners and the foot, so neighbouring walls still meet.
                    float edge = Mathf.Clamp01((width - Mathf.Abs(u)) * 1.6f) * Mathf.Clamp01(v * 1.2f);
                    return Mathf.Max(0f, ledge + grain) * edge;
                }
                Vector3 Point(int i, int j)
                {
                    float u = -width + 2f * width * i / columns, v = size.y * j / rows;
                    return centre + across * u + n * (reach + Push(u, v)) + Vector3.up * (v - half.y);
                }
                for (int i = 0; i < columns; i++)
                    for (int j = 0; j < rows; j++)
                    {
                        float u = -width + 2f * width * i / columns, v = size.y * j / rows;
                        float band = Mathf.Repeat(v * 1.3f + Noise(u * 0.5f + side * 3f, seed) * 0.8f, 1f);
                        Color stone = strata[(Mathf.FloorToInt(v * 1.3f) + side) % strata.Length] *
                            (0.85f + Noise(i * 0.7f, j * 0.7f + seed) * 0.35f);
                        if (band < 0.1f && j > 1) stone = Hex(Winter ? "#E6EEF9" : "#62904A") * (0.85f + Noise(i, j) * 0.3f);   // snow or moss on the ledges
                        Vector3 p0 = Point(i, j), p1 = Point(i, j + 1), p2 = Point(i + 1, j + 1), p3 = Point(i + 1, j);
                        rock.Triangle(p0, p1, p2, stone);
                        rock.Triangle(p0, p2, p3, stone);
                    }
            }
            // Mossy top, a touch proud of the collider so nothing flickers through it.
            for (int i = 0; i < columns; i++)
                for (int j = 0; j < columns; j++)
                {
                    Vector3 Top(int a2, int b2) => centre + new Vector3(-half.x + size.x * a2 / columns, half.y + 0.04f,
                        -half.z + size.z * b2 / columns);
                    Color moss = Hex(Winter ? "#EDF3FB" : "#5F8C48") * (0.85f + Noise(i * 0.8f + seed, j * 0.8f) * 0.35f);
                    rock.Triangle(Top(i, j), Top(i, j + 1), Top(i + 1, j + 1), moss);
                    rock.Triangle(Top(i, j), Top(i + 1, j + 1), Top(i + 1, j), moss);
                }
            Place("Crag", rock, Paint, Vector3.zero);

            var leaf = Shape.Leaf();
            for (int i = 0; i < 26; i++)   // creepers over the lip
            {
                float x = (Hash(i, seed) - 0.5f) * size.x, z = i % 2 == 0 ? half.z : -half.z;
                for (float y = 0f; y < 0.4f + Hash(i, 3) * 1.5f; y += 0.26f)
                    Put(Winter ? Snow : Foliage, leaf, centre + V(x, half.y - y, z * 1.04f),
                        Quaternion.Euler(0f, z > 0f ? 0f : 180f, 160f + Hash(i, 7) * 40f), Vector3.one * 0.3f,
                        Hex(Winter ? "#E8F0FA" : "#6B9E3E"));
            }
        }

        /// <summary>Caps and glowing spots that turn a bounce wall into a giant fungus.</summary>
        public void Fungus(Vector3 top, float width)
        {
            var cap = Shape.Lathe(new[] { 0.5f, 0.45f, 0.28f, 0.02f }, new[] { 0f, 0.18f, 0.34f, 0.4f }, 10).Faceted();
            var spot = Shape.Ball(8, 5);
            for (int i = 0; i < 3; i++)
                Put(Paint, cap, top + V((i - 1) * width * 0.34f, -0.05f, 0f), Quaternion.identity,
                    Vector3.one * (i == 1 ? 1.5f : 1.1f), Hex(i == 1 ? "#FF6FA5" : "#E2598B"));
            for (int i = 0; i < 16; i++)
                for (int side = -1; side <= 1; side += 2)
                {
                    var at = top + V((Hash(i, 1) - 0.5f) * width * 0.85f, -0.3f - Hash(i, 2) * 2.2f, side * 0.31f);
                    Put(Paint, spot, at, Quaternion.identity, V(0.075f, 0.075f, 0.02f) * (0.6f + Hash(i, 3)), Hex("#F2BFD2"));
                }
        }

        /// <summary>A cluster of glowing crystals.</summary>
        public void Crystals(Vector3 at, string hex, float size)
        {
            var shard = Shape.Lathe(new[] { 0.18f, 0.24f, 0.001f }, new[] { 0f, 0.7f, 1f }, 6).Faceted();
            for (int i = 0; i < 6; i++)
                Put(Shine, shard, at, Quaternion.Euler((i % 3) * 18f, i * 61f, 0f), Vector3.one * size * (1f - i * 0.11f),
                    Hex(hex) * (0.8f + (i % 3) * 0.2f));
        }
    }
}
