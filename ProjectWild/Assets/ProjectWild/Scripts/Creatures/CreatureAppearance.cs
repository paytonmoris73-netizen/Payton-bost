using System;
using UnityEngine;

namespace ProjectWild.Creatures
{
    /// <summary>
    /// Builds the modular model: torso, head, eyes, two part arms, hands, legs and the features of each kind.
    /// Details are placed on the real body surface and merged per moving part.
    /// </summary>
    public class CreatureAppearance : MonoBehaviour
    {
        public Transform Head { get; private set; }
        public Transform LeftHand { get; private set; }
        public Transform RightHand { get; private set; }
        public Transform LeftEye { get; private set; }
        public Transform RightEye { get; private set; }
        public Transform Mouth { get; private set; }
        public Transform Tongue { get; private set; }
        public Transform LeftCheek { get; private set; }
        public Transform RightCheek { get; private set; }
        public Transform[] Crest { get; private set; }

        Transform root, leftUpper, leftFore, rightUpper, rightFore;
        Vector3 leftShoulder, rightShoulder;
        CreatureDefinition d;
        System.Random random;
        Color primary, secondary, accent, glow, dark, shade;
        Vector3 faceEyeRest = Vector3.one, faceMouthRest = Vector3.one, faceCheekRest = Vector3.one, faceTongueRest = Vector3.one;
        Quaternion faceHeadRest = Quaternion.identity;

        public void Build(CreatureDefinition definition)
        {
            d = definition;
            if (d == null) { Debug.LogWarning("CreatureAppearance: no definition.", this); return; }
            Clear();
            random = new System.Random(((int)d.kind + 1) * 977);
            primary = Shape.Hex(d.primary);
            secondary = Shape.Hex(d.secondary);
            accent = Shape.Hex(d.accent);
            glow = Shape.Hex(d.glow);
            dark = Shape.Hex("#120D18");
            shade = Color.Lerp(primary, dark, 0.45f);
            root = Node("Model", transform, Vector3.zero);

            var body = new Shape();
            var bodyGlow = new Shape();
            Torso(body);
            Legs(body);

            float hr = d.headRadius;
            Head = Node("Head", root, new Vector3(0f, d.bodyHeight + hr * 0.55f, d.lean + 0.04f));
            var head = new Shape();
            var headGlow = new Shape();
            Skull(head);
            LeftEye = Eye(head, -1f);
            RightEye = Eye(head, 1f);
            Mouth = Node("Mouth", Head, new Vector3(0f, -hr * 0.42f, hr * 0.98f));
            var smile = new Shape();
            smile.Add(Shape.Tube(new[] { new Vector3(-hr * 0.2f, hr * 0.03f, -hr * 0.04f), new Vector3(0f, -hr * 0.03f, 0f),
                new Vector3(hr * 0.2f, hr * 0.03f, -hr * 0.04f) }, new[] { 0.002f, hr * 0.035f, 0.002f }),
                Vector3.zero, Vector3.one, dark);
            Render(Mouth, smile, d.surface);

            // Rosy cheeks: the warm, friendly look the whole family shares.
            Color blush = Color.Lerp(primary, Shape.Hex("#FF8CA6"), 0.72f);
            LeftCheek = Cheek(-1f, blush);
            RightCheek = Cheek(1f, blush);

            // The open mouth and tongue, built full then closed to nothing. The voice opens them
            // by growing the geometry back, so the mouth never fades: at silence it is simply not there.
            Tongue = Node("MouthOpen", Head, new Vector3(0f, -hr * 0.46f, hr * 0.9f));
            var open = new Shape();
            open.Add(Shape.Ball(10, 6), new Vector3(0f, 0f, -hr * 0.12f),
                new Vector3(hr * 0.5f, hr * 0.44f, hr * 0.5f), Shape.Hex("#37121F"));          // dark cavity
            open.Add(Shape.Ball(8, 5), new Vector3(0f, -hr * 0.13f, hr * 0.06f),
                new Vector3(hr * 0.34f, hr * 0.15f, hr * 0.42f), Shape.Hex("#E8738A"));         // tongue
            Render(Tongue, open, d.surface);

            Crest = new[] { Node("Crest", Head, new Vector3(-hr * 0.55f, hr * 0.72f, -hr * 0.05f)),
                            Node("Crest", Head, new Vector3(hr * 0.55f, hr * 0.72f, -hr * 0.05f)) };

            var upperArm = new Shape();
            var foreArm = new Shape();
            var armGlow = new Shape();
            Arm(upperArm, 0.55f, 0.85f);
            Arm(foreArm, 0.62f, 1.25f);

            switch (d.kind)
            {
                case CreatureKind.Moss: Moss(body, head, upperArm, foreArm); break;
                case CreatureKind.Ember: Ember(body, bodyGlow, head, headGlow, armGlow); break;
                case CreatureKind.Bubble: Bubble(body, bodyGlow, head); break;
                default: Zip(body, head); break;
            }

            Render(Node("Torso", root, Vector3.zero), body, d.surface);
            Render(Node("TorsoGlow", root, Vector3.zero), bodyGlow, d.emissive);
            Render(Node("Skull", Head, Vector3.zero), head, d.surface);
            Render(Node("HeadGlow", Head, Vector3.zero), headGlow, d.emissive);

            float shoulderY = d.bodyHeight * 0.8f;
            float shoulderX = Radius(0.8f) * 0.95f;
            leftShoulder = new Vector3(-shoulderX, shoulderY, d.lean * 0.8f);
            rightShoulder = new Vector3(shoulderX, shoulderY, d.lean * 0.8f);
            LeftHand = Hand(-1f);
            RightHand = Hand(1f);
            var upperMesh = upperArm.ToMesh("UpperArm");
            var foreMesh = foreArm.ToMesh("ForeArm");
            leftUpper = Limb("LeftUpperArm", upperMesh);
            rightUpper = Limb("RightUpperArm", upperMesh);
            leftFore = Limb("LeftForeArm", foreMesh);
            rightFore = Limb("RightForeArm", foreMesh);
            if (!armGlow.Empty)
            {
                var mesh = armGlow.ToMesh("ArmGlow");
                Attach(leftFore, mesh, d.emissive);
                Attach(rightFore, mesh, d.emissive);
            }
            faceEyeRest = LeftEye.localScale;
            faceMouthRest = Mouth.localScale;
            faceCheekRest = LeftCheek.localScale;
            faceHeadRest = Head.localRotation;
            Tongue.localScale = Vector3.zero;   // closed until the voice opens it

            StretchArms();
        }

        /// <summary>
        /// Poses the face for how loud the player is, 0 (calm) to 1 (shouting), plus a 0..1 blink.
        /// The eyes bulge, the mouth opens and the tongue flops out, the cheeks puff and the head tilts
        /// back. Every change is a continuous blend from the rest pose, so the face never pops or fades.
        /// </summary>
        public void FacePose(float loudness, float blink)
        {
            if (Head == null) return;
            float l = Mathf.Clamp01(loudness);
            float open = Mathf.SmoothStep(0f, 1f, Mathf.Clamp01((l - 0.06f) / 0.94f));

            float bulge = Mathf.Lerp(1f, 1.85f, l);
            float lid = 1f - 0.9f * Mathf.Clamp01(blink);
            var eye = new Vector3(faceEyeRest.x * bulge, faceEyeRest.y * bulge * lid, faceEyeRest.z * bulge);
            if (LeftEye != null) LeftEye.localScale = eye;
            if (RightEye != null) RightEye.localScale = eye;

            if (Mouth != null)
                Mouth.localScale = new Vector3(faceMouthRest.x * (1f + 0.35f * l),
                                               faceMouthRest.y * (1f + 2.2f * open), faceMouthRest.z);
            if (Tongue != null) Tongue.localScale = faceTongueRest * open;

            var cheek = faceCheekRest * (1f + 0.55f * l);
            if (LeftCheek != null) LeftCheek.localScale = cheek;
            if (RightCheek != null) RightCheek.localScale = cheek;

            Head.localRotation = faceHeadRest * Quaternion.Euler(-13f * l, 0f, 0f);
        }

        /// <summary>A soft rosy disc on one cheek.</summary>
        Transform Cheek(float side, Color blush)
        {
            float hr = d.headRadius;
            var node = Node("Cheek", Head, Scalp(side * 42f, -6f, 0.006f));
            var disc = new Shape();
            disc.Add(Shape.Ball(8, 5), Vector3.zero, new Vector3(hr * 0.42f, hr * 0.3f, hr * 0.14f), blush);
            Render(node, disc, d.surface);
            return node;
        }

        public void Clear()
        {
            if (root == null) root = transform.Find("Model");
            if (root == null) return;
            if (Application.isPlaying) Destroy(root.gameObject);
            else DestroyImmediate(root.gameObject);
            root = null;
        }

        /// <summary>Two segment arms: the elbow bows out and back so the arms read as arms.</summary>
        public void StretchArms()
        {
            if (leftUpper == null || root == null) return;
            Bend(leftShoulder, root.InverseTransformPoint(LeftHand.position), -1f, leftUpper, leftFore);
            Bend(rightShoulder, root.InverseTransformPoint(RightHand.position), 1f, rightUpper, rightFore);
        }

        void Bend(Vector3 shoulder, Vector3 hand, float side, Transform upper, Transform fore)
        {
            float reach = (hand - shoulder).magnitude;
            float bow = Mathf.Max(0.03f, (d.armLength * 1.6f - reach) * 0.3f);
            Vector3 elbow = (shoulder + hand) * 0.5f + new Vector3(side * bow, bow * 0.2f, -bow * 0.6f);
            Stretch(upper, shoulder, elbow);
            Stretch(fore, elbow, hand);
        }

        void Stretch(Transform limb, Vector3 from, Vector3 to)
        {
            Vector3 along = to - from;
            float length = Mathf.Max(along.magnitude, 0.01f);
            limb.localPosition = from + along * 0.5f;
            limb.localRotation = Quaternion.FromToRotation(Vector3.up, along / length);
            limb.localScale = new Vector3(d.armThickness, length, d.armThickness);
        }

        // ---- shared anatomy -------------------------------------------------------------------

        float Radius(float t)
        {
            var p = d.bodyProfile;
            float x = Mathf.Clamp01(t) * (p.Length - 1);
            int i = Mathf.Min((int)x, p.Length - 2);
            return Mathf.Lerp(p[i], p[i + 1], x - i);
        }

        /// <summary>A point on (or lifted off) the torso. Angle 90 degrees faces forward.</summary>
        Vector3 Skin(float degrees, float t, float lift = 0f)
        {
            float a = degrees * Mathf.Deg2Rad, r = Radius(t) + lift;
            return new Vector3(Mathf.Cos(a) * r, t * d.bodyHeight, Mathf.Sin(a) * r * 0.85f + d.lean * t);
        }

        /// <summary>A point on (or lifted off) the head. Yaw 0 faces forward, pitch 90 is the crown.</summary>
        Vector3 Scalp(float yaw, float pitch, float lift = 0f)
        {
            float y = yaw * Mathf.Deg2Rad, p = pitch * Mathf.Deg2Rad, hr = d.headRadius;
            return new Vector3(Mathf.Sin(y) * Mathf.Cos(p) * (hr * 1.12f + lift), Mathf.Sin(p) * (hr * 0.95f + lift),
                Mathf.Cos(y) * Mathf.Cos(p) * (hr + lift));
        }

        float Next(float min, float max) => min + (float)random.NextDouble() * (max - min);

        void Torso(Shape body)
        {
            const int rings = 14;
            var radius = new float[rings];
            var height = new float[rings];
            for (int i = 0; i < rings; i++)
            {
                float t = i / (rings - 1f);
                radius[i] = Radius(t);
                height[i] = t * d.bodyHeight;
            }
            var torso = Shape.Lathe(radius, height, 18);
            for (int i = 0; i < torso.V.Count; i++)
            {
                Vector3 v = torso.V[i];
                float t = Mathf.Clamp01(v.y / d.bodyHeight);
                torso.V[i] = new Vector3(v.x, v.y, v.z * 0.85f + d.lean * t);
            }
            // The belly is painted on, so it can never sink inside the body.
            torso.Paint(v =>
            {
                float t = Mathf.Clamp01(v.y / d.bodyHeight);
                float front = (v.z - d.lean * t) / Mathf.Max(Radius(t) * 0.85f, 0.01f);
                float belly = Mathf.Clamp01((front - 0.45f) * 3f) * Mathf.Clamp01((0.8f - t) * 5f);
                return Color.Lerp(Color.Lerp(shade, primary, t * 1.4f), secondary, belly);
            });
            body.Add(torso, Vector3.zero, Vector3.one, Color.white);
        }

        void Skull(Shape head)
        {
            float hr = d.headRadius;
            var skull = Shape.Ball(22, 14);
            skull.Paint(v => Color.Lerp(shade, primary, Mathf.Clamp01(v.y * 1.6f + 0.7f)));
            head.Add(skull, Vector3.zero, new Vector3(hr * 2.24f, hr * 1.9f, hr * 2f), Color.white);
            // Brow ridge gives the face its determined look.
            for (int side = -1; side <= 1; side += 2)
                head.Add(Shape.Tube(new[] { Scalp(side * 6f, 16f, 0f), Scalp(side * 26f, 25f, 0.012f), Scalp(side * 52f, 24f, 0f) },
                    new[] { 0.004f, hr * 0.1f, 0.004f }, 8), Vector3.zero, Vector3.one, shade);
        }

        /// <summary>Large glowing eyes in dark sockets are the family trait shared by every WILD.</summary>
        Transform Eye(Shape head, float side)
        {
            float hr = d.headRadius, size = d.eyeSize;
            var rotation = Quaternion.Euler(-3f, side * 24f, side * 14f);
            Vector3 centre = Scalp(side * 25f, 1f, -0.012f);
            head.Add(Shape.Ball(10, 6), centre, rotation, new Vector3(size * 2.5f, size * 2.6f, hr * 0.16f), dark);
            var eye = Node("Eye", Head, Scalp(side * 25f, 1f, 0.004f));
            eye.localRotation = rotation;
            var glowShape = new Shape();
            glowShape.Add(Shape.Ball(10, 6), Vector3.zero, new Vector3(size * 2f, size * 2.1f, hr * 0.16f), glow);
            glowShape.Add(Shape.Ball(6, 4), new Vector3(-side * size * 0.25f, size * 0.35f, hr * 0.085f),
                new Vector3(size * 0.45f, size * 0.45f, 0.006f), Color.white);
            Render(eye, glowShape, d.emissive);
            return eye;
        }

        // Unit limb from y -0.5 to 0.5; scaled by thickness and length when posed.
        void Arm(Shape arm, float start, float end)
        {
            var limb = Shape.Lathe(new[] { start * 0.3f, start * 0.56f, Mathf.Lerp(start, end, 0.6f) * 0.55f, end * 0.5f, end * 0.28f },
                new[] { -0.55f, -0.42f, 0.1f, 0.34f, 0.55f }, 14);
            limb.Paint(v => Color.Lerp(shade, primary, Mathf.Clamp01(v.y + 0.7f)));
            arm.Add(limb, Vector3.zero, Vector3.one, Color.white);
        }

        Transform Limb(string name, Mesh mesh)
        {
            var limb = Node(name, root, Vector3.zero);
            Attach(limb, mesh, d.surface);
            return limb;
        }

        void Legs(Shape body)
        {
            float w = d.armThickness;
            for (int side = -1; side <= 1; side += 2)
            {
                Vector3 hip = new Vector3(side * Radius(0.15f) * 0.6f, d.bodyHeight * 0.18f, 0f);
                Vector3 knee = new Vector3(side * (Radius(0.15f) + 0.07f), d.bodyHeight * 0.12f, 0.11f);
                Vector3 ankle = new Vector3(side * (Radius(0.15f) + 0.03f), -0.03f, 0.02f);
                body.Add(Shape.Tube(new[] { hip, knee, ankle }, new[] { w * 0.85f, w * 0.7f, w * 0.45f }, 10),
                    Vector3.zero, Vector3.one, primary);
                body.Add(Shape.Ball(10, 6), knee, Vector3.one * w * 1.35f, primary);
                body.Add(Shape.Ball(10, 6), ankle + new Vector3(0f, -0.012f, 0.05f),
                    new Vector3(d.handSize * 0.9f, d.handSize * 0.5f, d.handSize * 1.4f), shade);
                for (int toe = -1; toe <= 1; toe++)
                    body.Add(Shape.Ball(6, 4), ankle + new Vector3(toe * d.handSize * 0.3f, -0.025f, 0.05f + d.handSize * 0.65f),
                        new Vector3(d.handSize * 0.28f, d.handSize * 0.25f, d.handSize * 0.45f), accent);
            }
        }

        Transform Hand(float side)
        {
            var hand = Node(side < 0f ? "LeftHand" : "RightHand", root,
                new Vector3(side * d.armLength, d.bodyHeight * 0.16f, d.lean + 0.14f));
            BuildPaw(hand, d);
            return hand;
        }

        /// <summary>Three thick clawed fingers and a thumb. Also used for the player's own hands.</summary>
        public static void BuildPaw(Transform parent, CreatureDefinition d)
        {
            float s = d.handSize;
            Color palm = Shape.Hex(d.primary), tip = Shape.Hex(d.accent);
            var paw = new Shape();
            paw.Add(Shape.Ball(10, 6), Vector3.zero, new Vector3(s * 1.35f, s * 0.8f, s * 1.3f), palm);
            for (int i = -1; i <= 2; i++)
            {
                bool thumb = i == 2;
                Vector3 a = thumb ? new Vector3(-s * 0.55f, -s * 0.05f, s * 0.05f) : new Vector3(i * s * 0.42f, 0f, s * 0.4f);
                Vector3 b = thumb ? new Vector3(-s * 0.95f, -s * 0.12f, s * 0.45f) : new Vector3(i * s * 0.52f, -s * 0.02f, s * 0.95f);
                Vector3 c = b + new Vector3(thumb ? 0f : i * s * 0.05f, -s * 0.28f, s * 0.22f);
                paw.Add(Shape.Tube(new[] { a, b }, new[] { s * 0.23f, s * 0.2f }, 8), Vector3.zero, Vector3.one, palm);
                paw.Add(Shape.Ball(8, 5), b, Vector3.one * s * 0.42f, palm);
                paw.Add(Shape.Tube(new[] { b, c }, new[] { s * 0.19f, 0.002f }, 8), Vector3.zero, Vector3.one, tip);
            }
            Render(parent, paw, d.surface);
        }

        // ---- the four kinds -------------------------------------------------------------------

        /// <summary>Layered leaves over back, shoulders, crown and forearms; branching antlers.</summary>
        void Moss(Shape body, Shape head, Shape upperArm, Shape foreArm)
        {
            var leaf = Shape.Leaf();
            Color[] greens = { primary, secondary, Color.Lerp(primary, secondary, 0.5f), shade };
            for (int i = 0; i < 190; i++)
            {
                float angle = i * 137.5f % 360f, t = Next(0.15f, 1f);
                bool front = Mathf.Sin(angle * Mathf.Deg2Rad) > 0.55f && t < 0.78f;
                if (front) continue;
                Vector3 at = Skin(angle, t, 0.008f);
                var outward = new Vector3(Mathf.Cos(angle * Mathf.Deg2Rad), 0f, Mathf.Sin(angle * Mathf.Deg2Rad));
                body.Add(leaf, at, Quaternion.LookRotation(outward) * Quaternion.Euler(Next(135f, 165f), Next(-25f, 25f), Next(-25f, 25f)),
                    Vector3.one * Next(0.08f, 0.125f), greens[i % 4]);
            }
            for (int i = 0; i < 110; i++)
            {
                float yaw = Next(-180f, 180f), pitch = Next(-10f, 85f);
                if (Mathf.Abs(yaw) < 65f && pitch < 45f) continue; // keep the face clear
                Vector3 at = Scalp(yaw, pitch, 0.004f);
                head.Add(leaf, at, Quaternion.LookRotation(at.normalized) * Quaternion.Euler(Next(120f, 155f), Next(-30f, 30f), 0f),
                    Vector3.one * Next(0.055f, 0.085f), greens[i % 3]);
            }
            foreach (var arm in new[] { upperArm, foreArm })
                for (int i = 0; i < 26; i++)
                {
                    float a = i * 2.4f, y = Next(-0.4f, 0.3f);
                    var outward = new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a));
                    // Arm space is squashed by thickness and length, so these scales are relative.
                    arm.Add(leaf, outward * 0.5f + Vector3.up * y,
                        Quaternion.LookRotation(outward) * Quaternion.Euler(-28f, 0f, Next(-20f, 20f)),
                        new Vector3(0.75f, 0.3f, 0.6f), greens[i % 3]);
                }
            for (int i = 0; i < 2; i++)
            {
                float side = i * 2 - 1, s = d.crestSize;
                var antler = new Shape();
                Vector3 bend = new Vector3(side * s * 0.45f, s * 0.75f, -s * 0.1f), end = new Vector3(side * s * 0.55f, s * 1.55f, -s * 0.15f);
                antler.Add(Shape.Tube(new[] { Vector3.zero, bend, end }, new[] { s * 0.15f, s * 0.1f, 0.003f }, 8), Vector3.zero, Vector3.one, accent);
                antler.Add(Shape.Tube(new[] { bend, bend + new Vector3(side * s * 0.6f, s * 0.3f, s * 0.1f) }, new[] { s * 0.08f, 0.002f }), Vector3.zero, Vector3.one, accent);
                antler.Add(Shape.Tube(new[] { (bend + end) * 0.5f, (bend + end) * 0.5f + new Vector3(-side * s * 0.3f, s * 0.45f, 0f) },
                    new[] { s * 0.07f, 0.002f }), Vector3.zero, Vector3.one, accent);
                antler.Add(leaf, bend, Quaternion.Euler(0f, 0f, -side * 110f), Vector3.one * s * 0.55f, secondary);
                Render(Crest[i], antler, d.surface);
            }
        }

        /// <summary>A wandering seam, each step projected back onto the surface it runs over.</summary>
        void Crack(Shape into, Func<float, float, Vector3> surface, float u, float v, float stepU, float stepV, float width)
        {
            var path = new Vector3[5];
            var radius = new float[5];
            for (int i = 0; i < path.Length; i++)
            {
                path[i] = surface(u, v);
                radius[i] = width * (i == 0 || i == 4 ? 0.25f : 1f);
                u += stepU + Next(-1f, 1f) * stepU * 1.2f;
                v += stepV * (i % 2 == 0 ? 1f : -0.4f);
            }
            into.Add(Shape.Tube(path, radius, 5), Vector3.zero, Vector3.one, glow);
        }

        /// <summary>Charred rock with a lava network, swept horns and tongues of flame.</summary>
        void Ember(Shape body, Shape bodyGlow, Shape head, Shape headGlow, Shape armGlow)
        {
            Func<float, float, Vector3> torso = (a, t) => Skin(a, Mathf.Clamp01(t), 0.004f);
            for (int i = 0; i < 22; i++)
                Crack(bodyGlow, torso, i * 137.5f % 360f, Next(0.1f, 0.85f), Next(-9f, 9f), Next(0.05f, 0.09f), 0.008f);
            for (int i = 0; i < 4; i++) // the heart of the fire, on the chest
                Crack(bodyGlow, torso, 90f, 0.56f, (i - 1.5f) * 9f, i < 2 ? 0.07f : -0.06f, 0.012f);
            Func<float, float, Vector3> skull = (yaw, pitch) => Scalp(yaw, pitch, 0.003f);
            for (int i = 0; i < 9; i++)
                Crack(headGlow, skull, Next(60f, 300f), Next(-30f, 50f), Next(-8f, 8f), Next(6f, 12f), 0.006f);
            Crack(headGlow, skull, 0f, 70f, 4f, -9f, 0.007f);
            for (int i = 0; i < 7; i++)
            {
                float a = i * 2.4f;
                var p = new Vector3[5];
                for (int k = 0; k < p.Length; k++)
                    p[k] = new Vector3(Mathf.Cos(a + k * 0.25f) * 0.53f, -0.4f + k * 0.2f, Mathf.Sin(a + k * 0.25f) * 0.53f);
                armGlow.Add(Shape.Tube(p, new[] { 0.01f, 0.055f, 0.04f, 0.055f, 0.01f }, 5), Vector3.zero, Vector3.one, glow);
            }
            // Jagged rock plates on the shoulders and back.
            for (int i = 0; i < 26; i++)
            {
                float angle = Next(150f, 390f), t = Next(0.55f, 0.98f);
                body.Add(Shape.Ball(6, 4, 0.35f, i).Faceted(), Skin(angle, t, -0.01f), Quaternion.Euler(Next(0f, 90f), Next(0f, 360f), 0f),
                    Vector3.one * Next(0.07f, 0.12f), i % 3 == 0 ? secondary : shade);
            }
            Color hot = Shape.Hex("#FFE27A");
            for (int i = 0; i < 7; i++)
            {
                float t = i / 6f;
                Vector3 at = Scalp(Next(-20f, 20f), 88f - t * 85f, -0.01f) + new Vector3(0f, 0f, -t * d.headRadius * 0.4f);
                Flame(headGlow, at, new Vector3(Next(-0.3f, 0.3f), 1f, -0.55f - t), d.crestSize * Next(0.8f, 1.5f), hot);
            }
            for (int side = -1; side <= 1; side += 2)
                for (int i = 0; i < 3; i++)
                    Flame(bodyGlow, Skin(90f + side * (90f + i * 18f), 0.86f, 0.02f), new Vector3(side * 0.6f, 1f, -0.3f),
                        d.crestSize * Next(0.6f, 1f), hot);
            for (int i = 0; i < 2; i++)
            {
                float side = i * 2 - 1, s = d.crestSize;
                var horn = new Shape();
                horn.Add(Shape.Tube(new[] { Vector3.zero, new Vector3(side * s * 0.75f, s * 0.5f, -s * 0.2f), new Vector3(side * s, s * 1.4f, -s * 0.8f) },
                    new[] { s * 0.3f, s * 0.19f, 0.003f }, 9), Vector3.zero, Vector3.one, accent);
                Render(Crest[i], horn, d.emissive);
            }
        }

        void Flame(Shape into, Vector3 from, Vector3 direction, float length, Color tip)
        {
            Vector3 along = direction.normalized;
            var flame = Shape.Tube(new[] { from, from + along * length * 0.4f + Vector3.forward * length * 0.08f, from + along * length },
                new[] { length * 0.2f, length * 0.15f, 0.002f }, 7);
            flame.Paint(v => Color.Lerp(tip, accent, Mathf.Clamp01((v - from).magnitude / length)));
            into.Add(flame, Vector3.zero, Vector3.one, Color.white);
        }

        /// <summary>Smooth and glossy, with bulb antennae, side fins, freckles and drifting bubbles.</summary>
        void Bubble(Shape body, Shape bodyGlow, Shape head)
        {
            float hr = d.headRadius;
            for (int i = 0; i < 40; i++)
                body.Add(Shape.Ball(6, 4), Skin(Next(140f, 400f), Next(0.2f, 0.9f), -0.008f), Vector3.one * Next(0.022f, 0.05f), secondary);
            for (int i = 0; i < 22; i++)
            {
                Vector3 at = Scalp(Next(55f, 305f), Next(-20f, 75f), -0.008f);
                head.Add(Shape.Ball(6, 4), at, Vector3.one * Next(0.02f, 0.045f), secondary);
            }
            for (int side = -1; side <= 1; side += 2)
            {
                // Webbed ear fin.
                Vector3 root0 = Scalp(side * 95f, 5f, -0.02f);
                head.Add(Shape.Ball(10, 6), root0 + new Vector3(side * hr * 0.3f, 0f, -0.02f), Quaternion.Euler(0f, side * 25f, side * 20f),
                    new Vector3(hr * 0.85f, hr * 0.42f, hr * 0.1f), secondary);
                head.Add(Shape.Ball(8, 5), root0 + new Vector3(side * hr * 0.72f, hr * 0.14f, -0.02f), Vector3.one * hr * 0.28f, accent);
            }
            for (int i = 0; i < 7; i++)
                bodyGlow.Add(Shape.Ball(10, 6), new Vector3((i % 2 == 0 ? 1f : -1f) * Next(0.3f, 0.45f), d.bodyHeight * Next(0.7f, 1.7f), Next(-0.2f, 0.05f)),
                    Vector3.one * Next(0.025f, 0.065f), accent);
            body.Add(Shape.Tube(new[] { Skin(270f, 0.2f, -0.02f), Skin(270f, 0.15f, 0.14f), Skin(270f, 0.45f, 0.24f) },
                new[] { 0.07f, 0.045f, 0.004f }, 10), Vector3.zero, Vector3.one, primary);
            for (int i = 0; i < 2; i++)
            {
                float side = i * 2 - 1, s = d.crestSize;
                var feeler = new Shape();
                Vector3 end = new Vector3(side * s * 0.7f, s * 1.25f, 0f);
                feeler.Add(Shape.Tube(new[] { Vector3.zero, new Vector3(side * s * 0.2f, s * 0.75f, 0.02f), end },
                    new[] { s * 0.11f, s * 0.07f, s * 0.07f }), Vector3.zero, Vector3.one, primary);
                feeler.Add(Shape.Ball(10, 6), end, Vector3.one * s * 0.75f, accent);
                feeler.Add(Shape.Ball(6, 4), end + new Vector3(-side * s * 0.15f, s * 0.18f, s * 0.29f), Vector3.one * s * 0.14f, Color.white);
                Render(Crest[i], feeler, d.surface);
            }
        }

        /// <summary>Huge ears, cheek ruff, back spines, striped tail.</summary>
        void Zip(Shape body, Shape head)
        {
            var tuft = Shape.Lathe(new[] { 0.5f, 0.3f, 0.01f }, new[] { 0f, 0.45f, 1f }, 6);
            for (int side = -1; side <= 1; side += 2)
                for (int i = 0; i < 4; i++)
                {
                    Vector3 at = Scalp(side * (70f + i * 6f), -12f - i * 11f, -0.025f);
                    head.Add(tuft, at, Quaternion.FromToRotation(Vector3.up, new Vector3(side, -0.25f - i * 0.2f, -0.2f).normalized),
                        new Vector3(0.05f, 0.11f - i * 0.012f, 0.03f), i % 2 == 0 ? primary : secondary);
                }
            for (int i = 0; i < 7; i++)
                body.Add(tuft, Skin(270f, 0.95f - i * 0.11f, -0.02f), Quaternion.Euler(-70f - i * 6f, 0f, 0f),
                    new Vector3(0.035f, 0.14f - i * 0.009f, 0.05f), accent);
            for (int i = -3; i <= 3; i++)
                body.Add(tuft, Skin(90f + i * 17f, 0.82f - Mathf.Abs(i) * 0.012f, -0.025f), Quaternion.Euler(160f, i * -12f, 0f),
                    new Vector3(0.07f, 0.11f, 0.035f), secondary);
            var tail = Shape.Tube(new[] { Skin(270f, 0.2f, -0.02f), new Vector3(0f, 0.05f, -0.36f), new Vector3(0.14f, 0.24f, -0.5f),
                new Vector3(0.2f, 0.48f, -0.43f), new Vector3(0.18f, 0.6f, -0.3f) }, new[] { 0.055f, 0.045f, 0.06f, 0.065f, 0.004f }, 10);
            tail.Paint(v => (int)((v.y - v.z) * 14f) % 2 == 0 && v.y > 0.12f ? accent : primary);
            body.Add(tail, Vector3.zero, Vector3.one, Color.white);
            var ear = Shape.Lathe(new[] { 0.22f, 0.5f, 0.4f, 0.2f, 0.005f }, new[] { 0f, 0.22f, 0.5f, 0.77f, 1f }, 12);
            for (int i = 0; i < 2; i++)
            {
                float side = i * 2 - 1, s = d.crestSize;
                var shape = new Shape();
                var tilt = Quaternion.Euler(-8f, 0f, -side * 34f);
                shape.Add(ear, Vector3.zero, tilt, new Vector3(s * 1.05f, s * 2.6f, s * 0.35f), primary);
                shape.Add(ear, tilt * new Vector3(0f, s * 0.25f, s * 0.11f), tilt, new Vector3(s * 0.65f, s * 1.9f, s * 0.16f), accent);
                Render(Crest[i], shape, d.surface);
            }
        }

        // ---- plumbing -------------------------------------------------------------------------

        static Transform Node(string name, Transform parent, Vector3 position)
        {
            var node = new GameObject(name).transform;
            node.SetParent(parent, false);
            node.localPosition = position;
            return node;
        }

        static void Render(Transform node, Shape shape, Material material)
        {
            if (!shape.Empty) Attach(node, shape.ToMesh(node.gameObject.name), material);
        }

        static void Attach(Transform node, Mesh mesh, Material material)
        {
            var go = new GameObject("Mesh");
            go.transform.SetParent(node, false);
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            go.AddComponent<MeshRenderer>().sharedMaterial = material;
        }
    }
}
