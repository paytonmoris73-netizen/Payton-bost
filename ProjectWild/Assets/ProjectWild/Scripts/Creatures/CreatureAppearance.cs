using UnityEngine;

namespace ProjectWild.Creatures
{
    /// <summary>Builds the modular model: body, head, face, crest and hands.</summary>
    public class CreatureAppearance : MonoBehaviour
    {
        public Transform Head { get; private set; }
        public Transform LeftHand { get; private set; }
        public Transform RightHand { get; private set; }
        public Transform LeftEye { get; private set; }
        public Transform RightEye { get; private set; }
        public Transform Mouth { get; private set; }
        public Transform[] Crest { get; private set; }
        public Transform LeftArm { get; private set; }
        public Transform RightArm { get; private set; }
        public Vector3 LeftShoulder { get; private set; }
        public Vector3 RightShoulder { get; private set; }
        float armThickness;

        Transform root;

        public void Build(CreatureDefinition d)
        {
            if (d == null) { Debug.LogWarning("CreatureAppearance: no definition.", this); return; }
            Clear();
            root = new GameObject("Model").transform;
            root.SetParent(transform, false);

            var radius = d.bodyProfile;
            var height = new float[radius.Length];
            for (int i = 0; i < height.Length; i++) height[i] = d.bodyHeight * i / (height.Length - 1);
            Part("Body", root, CreatureMeshes.Lathe(radius, height, 20, new Color(0.8f, 0.8f, 0.8f), Color.white),
                d.primary, Vector3.zero, Vector3.one);
            var ball = CreatureMeshes.Ball();
            Part("Belly", root, ball, d.secondary, new Vector3(0f, d.bodyHeight * 0.4f, d.headRadius * 0.75f),
                new Vector3(d.headRadius * 1.5f, d.bodyHeight * 0.55f, d.headRadius * 0.9f));

            float hr = d.headRadius;
            Head = new GameObject("Head").transform;
            Head.SetParent(root, false);
            Head.localPosition = new Vector3(0f, d.bodyHeight + hr * 0.6f, 0.04f);
            Part("Skull", Head, ball, d.primary, Vector3.zero, new Vector3(hr * 2.2f, hr * 1.9f, hr * 2f));
            LeftEye = Eye(d, ball, -1f);
            RightEye = Eye(d, ball, 1f);
            Mouth = Part("Mouth", Head, ball, d.dark, new Vector3(0f, -hr * 0.45f, hr * 0.9f),
                new Vector3(hr * 0.35f, hr * 0.08f, hr * 0.12f));

            Crest = BuildCrest(d, ball);
            Decorate(d, ball);

            armThickness = d.armThickness;
            LeftShoulder = new Vector3(-radius[radius.Length / 2], d.bodyHeight * 0.82f, 0f);
            RightShoulder = new Vector3(-LeftShoulder.x, LeftShoulder.y, 0f);
            LeftHand = BuildHand(d, ball, -1f);
            RightHand = BuildHand(d, ball, 1f);
            LeftArm = Part("LeftArm", root, ball, d.primary, Vector3.zero, Vector3.one);
            RightArm = Part("RightArm", root, ball, d.primary, Vector3.zero, Vector3.one);
            for (int side = -1; side <= 1; side += 2)
            {
                // Short bent legs give the crouched, knuckle walking silhouette.
                var leg = Part("Leg", root, ball, d.primary, new Vector3(side * 0.14f, 0.06f, 0.02f),
                    new Vector3(d.armThickness * 1.5f, d.armThickness * 2.4f, d.armThickness * 1.7f));
                leg.localRotation = Quaternion.Euler(25f, 0f, side * 18f);
                Part("Foot", root, ball, d.secondary, new Vector3(side * 0.18f, -0.05f, 0.08f),
                    new Vector3(d.handSize * 1.1f, d.handSize * 0.6f, d.handSize * 1.6f));
            }
            StretchArms();
        }

        /// <summary>Keeps each arm spanning shoulder to hand, wherever the hand is.</summary>
        public void StretchArms()
        {
            if (LeftArm == null || root == null) return;
            Stretch(LeftArm, LeftShoulder, root.InverseTransformPoint(LeftHand.position));
            Stretch(RightArm, RightShoulder, root.InverseTransformPoint(RightHand.position));
        }

        void Stretch(Transform arm, Vector3 from, Vector3 to)
        {
            Vector3 along = to - from;
            float length = Mathf.Max(along.magnitude, 0.01f);
            arm.localPosition = from + along * 0.5f;
            arm.localRotation = Quaternion.FromToRotation(Vector3.up, along / length);
            arm.localScale = new Vector3(armThickness, length * 1.1f, armThickness);
        }

        void Decorate(CreatureDefinition d, Mesh ball)
        {
            var random = new System.Random(d.displayName.Length * 31 + d.tufts);
            float radius = d.bodyProfile[d.bodyProfile.Length / 2];
            Mesh leaf = CreatureMeshes.Petal(0.6f, 0.6f);
            for (int i = 0; i < d.tufts; i++)
            {
                float a = i * 2.4f; // golden angle spread
                float y = d.bodyHeight * (0.25f + 0.65f * (float)random.NextDouble());
                var outward = new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a));
                if (outward.z > 0.7f) outward.z = -outward.z; // keep the face and belly clear
                var t = Part("Tuft", root, leaf, i % 2 == 0 ? d.secondary : d.primary, outward * radius * 0.9f + Vector3.up * y,
                    new Vector3(0.1f, 0.12f, 0.03f));
                t.localRotation = Quaternion.LookRotation(outward) * Quaternion.Euler(140f, 0f, 0f);
            }
            for (int i = 0; i < d.glowSeams; i++)
            {
                float a = i * 2.4f;
                float y = d.bodyHeight * (0.2f + 0.7f * (float)random.NextDouble());
                var outward = new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a));
                var t = Part("Seam", root, ball, d.glow, outward * radius * 0.95f + Vector3.up * y,
                    new Vector3(0.015f, 0.11f, 0.02f));
                t.localRotation = Quaternion.LookRotation(outward) * Quaternion.Euler(0f, 0f, random.Next(-60, 60));
            }
        }

        public void Clear()
        {
            if (root == null) root = transform.Find("Model");
            if (root == null) return;
            if (Application.isPlaying) Destroy(root.gameObject);
            else DestroyImmediate(root.gameObject);
            root = null;
        }

        // Large glowing eyes are the family trait shared by every WILD.
        Transform Eye(CreatureDefinition d, Mesh ball, float side)
        {
            float hr = d.headRadius;
            var eye = new GameObject("Eye").transform;
            eye.SetParent(Head, false);
            eye.localPosition = new Vector3(side * hr * 0.45f, hr * 0.05f, hr * 0.88f);
            eye.localRotation = Quaternion.Euler(0f, side * 14f, side * 8f);
            Part("Glow", eye, ball, d.glow, Vector3.zero, new Vector3(d.eyeSize * 2f, d.eyeSize * 2.3f, d.eyeSize));
            return eye;
        }

        /// <summary>Two mirrored head features; each silhouette reads from across the map.</summary>
        Transform[] BuildCrest(CreatureDefinition d, Mesh ball)
        {
            float hr = d.headRadius, size = d.crestSize;
            var result = new Transform[2];
            for (int i = 0; i < 2; i++)
            {
                float side = i * 2 - 1;
                var c = new GameObject("Crest").transform;
                c.SetParent(Head, false);
                c.localPosition = new Vector3(side * hr * 0.6f, hr * 0.7f, -hr * 0.05f);
                c.localRotation = Quaternion.Euler(0f, 0f, -side * 30f);
                result[i] = c;
                switch (d.crest)
                {
                    case CrestStyle.Antlers: // branching wooden antlers
                        Mesh tine = CreatureMeshes.Petal(0.3f, 0.3f);
                        Part("Beam", c, tine, d.accent, Vector3.zero, new Vector3(size * 0.6f, size * 1.5f, size * 0.6f));
                        Part("Tine", c, tine, d.accent, new Vector3(0f, size * 0.55f, 0f), new Vector3(size * 0.45f, size * 0.8f, size * 0.45f))
                            .localRotation = Quaternion.Euler(0f, 0f, -side * 55f);
                        Part("Tine", c, tine, d.accent, new Vector3(0f, size * 0.95f, 0f), new Vector3(size * 0.4f, size * 0.6f, size * 0.4f))
                            .localRotation = Quaternion.Euler(0f, 0f, side * 45f);
                        break;
                    case CrestStyle.FlameHorns: // swept back horns and a flame tongue
                        c.localRotation = Quaternion.Euler(-35f, 0f, -side * 35f);
                        Part("Horn", c, CreatureMeshes.Petal(0.55f, 0.8f), d.accent, Vector3.zero, new Vector3(size, size * 1.7f, size * 0.7f));
                        if (i == 0)
                        {
                            var flame = Part("Flame", Head, CreatureMeshes.Petal(0.6f, 0.75f), d.glow,
                                new Vector3(0f, hr * 0.8f, 0f), new Vector3(size * 0.8f, size * 1.8f, size * 0.4f));
                            flame.localRotation = Quaternion.Euler(-30f, 0f, 0f);
                        }
                        break;
                    case CrestStyle.Antennae: // bubble tipped feelers
                        Part("Stalk", c, CreatureMeshes.Petal(0.2f, 0f), d.primary, Vector3.zero, new Vector3(size * 0.6f, size * 1.2f, size * 0.6f));
                        Part("Bulb", c, ball, d.accent, new Vector3(0f, size * 1.35f, 0f), Vector3.one * size * 0.75f);
                        break;
                    default: // tall pointed ears
                        Part("Ear", c, CreatureMeshes.Petal(0.6f, 0.5f), d.primary, Vector3.zero, new Vector3(size, size * 2.4f, size * 0.35f));
                        Part("Inner", c, CreatureMeshes.Petal(0.4f, 0.5f), d.accent, new Vector3(0f, size * 0.2f, size * 0.06f),
                            new Vector3(size, size * 1.8f, size * 0.3f));
                        break;
                }
            }
            return result;
        }

        Transform BuildHand(CreatureDefinition d, Mesh ball, float side)
        {
            var hand = new GameObject(side < 0f ? "LeftHand" : "RightHand").transform;
            hand.SetParent(root, false);
            hand.localPosition = new Vector3(side * d.armLength, d.bodyHeight * 0.45f, 0.08f);
            BuildPaw(hand, d, ball);
            return hand;
        }

        /// <summary>Also used on its own for the local player's first person hands.</summary>
        public static void BuildPaw(Transform parent, CreatureDefinition d, Mesh ball)
        {
            float size = d.handSize;
            Part("Palm", parent, ball, d.secondary, Vector3.zero, new Vector3(size * 1.3f, size * 0.8f, size * 1.4f));
            for (int i = -1; i <= 1; i++)
                Part("Finger", parent, ball, d.accent, new Vector3(i * size * 0.45f, -size * 0.1f, size * 0.75f),
                    new Vector3(size * 0.38f, size * 0.38f, size * 0.8f));
        }

        static Transform Part(string name, Transform parent, Mesh mesh, Material material, Vector3 position, Vector3 scale)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = position;
            go.transform.localScale = scale;
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            go.AddComponent<MeshRenderer>().sharedMaterial = material;
            return go.transform;
        }
    }
}
