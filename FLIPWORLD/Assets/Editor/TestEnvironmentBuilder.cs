using UnityEngine;
using UnityEditor;

namespace FlipWorld.Editor
{
    public class TestEnvironmentBuilder : UnityEditor.Editor
    {
        [MenuItem("FLIPWORLD/Build Test Environment")]
        public static void BuildTestEnvironment()
        {
            ClearExistingEnvironment();

            CreateLighting();
            CreateSkybox();

            GameObject floor = CreatePlatform("StartPlatform", Vector3.zero, new Vector3(12, 1, 12), HexColor("4FC3F7"));
            CreateSpawnPoint(floor.transform);

            CreatePlatform("Bridge1", new Vector3(0, 0, 10), new Vector3(4, 1, 8), HexColor("81D4FA"));

            CreateWallRunSection();

            CreateCeilingRunSection();

            CreateFloatingPlatforms();

            CreateGravityTransitionChallenge();

            CreateFinishPlatform();

            CreateCollectibles();
            CreateCheckpoints();
            CreateBoundaryWalls();

            Debug.Log("FLIPWORLD Test Environment built successfully.");
        }

        private static void ClearExistingEnvironment()
        {
            var existing = GameObject.Find("TestEnvironment");
            if (existing != null) DestroyImmediate(existing);
        }

        private static void CreateLighting()
        {
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = HexColor("B3E5FC");
            RenderSettings.ambientEquatorColor = HexColor("E1F5FE");
            RenderSettings.ambientGroundColor = HexColor("FFF9C4");

            var sun = GameObject.Find("Directional Light");
            if (sun == null)
            {
                sun = new GameObject("Directional Light");
                sun.AddComponent<Light>();
            }

            var light = sun.GetComponent<Light>();
            light.type = LightType.Directional;
            light.color = new Color(1f, 0.95f, 0.85f);
            light.intensity = 1.2f;
            light.shadows = LightShadows.Soft;
            sun.transform.rotation = Quaternion.Euler(45, -30, 0);
        }

        private static void CreateSkybox()
        {
            UnityEngine.Camera.main.clearFlags = CameraClearFlags.SolidColor;
            UnityEngine.Camera.main.backgroundColor = HexColor("87CEEB");
        }

        private static void CreateWallRunSection()
        {
            var parent = new GameObject("WallRunSection");
            parent.transform.position = new Vector3(0, 0, 18);

            CreatePlatform("WallBase", new Vector3(0, 0, 18), new Vector3(4, 1, 4), HexColor("FFB74D"), parent.transform);

            CreatePlatform("WallSurface", new Vector3(-4, 4, 20), new Vector3(1, 8, 12), HexColor("FF8A65"), parent.transform);

            CreatePlatform("WallLedge", new Vector3(-3.5f, 8, 26), new Vector3(4, 1, 4), HexColor("FFCC80"), parent.transform);

            CreateGravityZoneTrigger(
                new Vector3(-2, 2, 19), new Vector3(3, 3, 3),
                Core.GravityAxis.Right, parent.transform
            );
        }

        private static void CreateCeilingRunSection()
        {
            var parent = new GameObject("CeilingRunSection");
            parent.transform.position = new Vector3(0, 8, 30);

            CreatePlatform("CeilingApproach", new Vector3(0, 8, 30), new Vector3(4, 1, 4), HexColor("CE93D8"), parent.transform);

            CreatePlatform("Ceiling", new Vector3(0, 14, 36), new Vector3(10, 1, 12), HexColor("BA68C8"), parent.transform);

            CreatePlatform("CeilingExit", new Vector3(0, 8, 42), new Vector3(4, 1, 4), HexColor("CE93D8"), parent.transform);

            CreateGravityZoneTrigger(
                new Vector3(0, 11, 31), new Vector3(4, 3, 3),
                Core.GravityAxis.Up, parent.transform
            );

            CreateGravityZoneTrigger(
                new Vector3(0, 11, 41), new Vector3(4, 3, 3),
                Core.GravityAxis.Down, parent.transform
            );
        }

        private static void CreateFloatingPlatforms()
        {
            var parent = new GameObject("FloatingPlatforms");

            Vector3[] positions = {
                new(3, 10, 48),
                new(-2, 13, 52),
                new(4, 16, 56),
                new(-1, 19, 60),
                new(2, 22, 64)
            };

            Color[] colors = {
                HexColor("80DEEA"),
                HexColor("80CBC4"),
                HexColor("A5D6A7"),
                HexColor("C5E1A5"),
                HexColor("E6EE9C")
            };

            for (int i = 0; i < positions.Length; i++)
            {
                float size = 3f - i * 0.3f;
                CreatePlatform(
                    $"FloatingPlatform_{i}",
                    positions[i],
                    new Vector3(size, 0.6f, size),
                    colors[i],
                    parent.transform
                );
            }
        }

        private static void CreateGravityTransitionChallenge()
        {
            var parent = new GameObject("GravityChallenge");

            CreatePlatform("ChallengeStart", new Vector3(0, 25, 68), new Vector3(5, 1, 5), HexColor("FFF176"), parent.transform);

            CreatePlatform("LeftWall", new Vector3(-6, 28, 72), new Vector3(1, 6, 6), HexColor("FFD54F"), parent.transform);
            CreatePlatform("RightWall", new Vector3(6, 28, 72), new Vector3(1, 6, 6), HexColor("FFD54F"), parent.transform);
            CreatePlatform("TopCeiling", new Vector3(0, 32, 72), new Vector3(12, 1, 6), HexColor("FFCA28"), parent.transform);

            CreatePlatform("ChallengeExit", new Vector3(0, 25, 78), new Vector3(5, 1, 5), HexColor("FFF176"), parent.transform);
        }

        private static void CreateFinishPlatform()
        {
            var finish = CreatePlatform("FinishPlatform", new Vector3(0, 25, 86), new Vector3(8, 1, 8), HexColor("66BB6A"));

            var trigger = new GameObject("FinishTrigger");
            trigger.transform.position = new Vector3(0, 26.5f, 86);
            trigger.transform.SetParent(finish.transform);

            var box = trigger.AddComponent<BoxCollider>();
            box.size = new Vector3(6, 3, 6);
            box.isTrigger = true;

            trigger.AddComponent<Level.LevelFinishTrigger>();
        }

        private static void CreateCollectibles()
        {
            var parent = new GameObject("Collectibles");

            Vector3[] positions = {
                new(0, 2, 5),
                new(0, 2, 14),
                new(-3, 6, 22),
                new(0, 16, 36),
                new(3, 12, 48),
                new(-2, 15, 52),
                new(0, 27, 72),
                new(0, 27, 86)
            };

            foreach (var pos in positions)
            {
                CreateCollectibleObject(pos, parent.transform);
            }
        }

        private static void CreateCheckpoints()
        {
            Vector3[] positions = {
                new(0, 1.5f, 18),
                new(0, 9.5f, 42),
                new(0, 26, 68)
            };

            for (int i = 0; i < positions.Length; i++)
            {
                var cp = new GameObject($"Checkpoint_{i}");
                cp.transform.position = positions[i];
                cp.tag = "Checkpoint";

                var col = cp.AddComponent<BoxCollider>();
                col.size = new Vector3(3, 3, 1);
                col.isTrigger = true;

                cp.AddComponent<Level.Checkpoint>();

                var flag = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
                flag.name = "FlagPole";
                flag.transform.SetParent(cp.transform);
                flag.transform.localPosition = new Vector3(0, 1, 0);
                flag.transform.localScale = new Vector3(0.1f, 1.5f, 0.1f);
                SetColor(flag, HexColor("FFEB3B"));
            }
        }

        private static void CreateBoundaryWalls()
        {
            var parent = new GameObject("Boundaries");

            CreatePlatform("BoundaryLeft", new Vector3(-15, 15, 40), new Vector3(1, 50, 120), new Color(1, 1, 1, 0), parent.transform);
            CreatePlatform("BoundaryRight", new Vector3(15, 15, 40), new Vector3(1, 50, 120), new Color(1, 1, 1, 0), parent.transform);
        }

        private static void CreateSpawnPoint(Transform parent)
        {
            var spawn = new GameObject("SpawnPoint");
            spawn.transform.position = new Vector3(0, 2, 0);
            spawn.transform.SetParent(parent);
        }

        private static GameObject CreatePlatform(string name, Vector3 position, Vector3 scale, Color color, Transform parent = null)
        {
            var obj = GameObject.CreatePrimitive(PrimitiveType.Cube);
            obj.name = name;
            obj.transform.position = position;
            obj.transform.localScale = scale;
            obj.isStatic = true;

            if (parent != null) obj.transform.SetParent(parent);

            SetColor(obj, color);
            return obj;
        }

        private static void CreateGravityZoneTrigger(Vector3 position, Vector3 size, Core.GravityAxis axis, Transform parent)
        {
            var zone = new GameObject($"GravityZone_{axis}");
            zone.transform.position = position;
            zone.transform.SetParent(parent);

            var col = zone.AddComponent<BoxCollider>();
            col.size = size;
            col.isTrigger = true;

            var gz = zone.AddComponent<Level.GravityZone>();
            var field = gz.GetType().GetField("zoneGravity",
                System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance);
            if (field != null) field.SetValue(gz, axis);
        }

        private static void CreateCollectibleObject(Vector3 position, Transform parent)
        {
            var obj = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            obj.name = "Collectible";
            obj.transform.position = position;
            obj.transform.localScale = Vector3.one * 0.6f;
            obj.transform.SetParent(parent);

            var col = obj.GetComponent<SphereCollider>();
            col.isTrigger = true;
            col.radius = 1.5f;

            obj.AddComponent<Level.Collectible>();
            SetColor(obj, HexColor("FFD700"));
        }

        private static void SetColor(GameObject obj, Color color)
        {
            var renderer = obj.GetComponent<Renderer>();
            if (renderer == null) return;

            var mat = new Material(Shader.Find("Universal Render Pipeline/Lit"));
            if (mat.shader == null) mat = new Material(Shader.Find("Standard"));
            mat.color = color;
            renderer.sharedMaterial = mat;
        }

        private static Color HexColor(string hex)
        {
            ColorUtility.TryParseHtmlString("#" + hex, out Color color);
            return color;
        }
    }
}
