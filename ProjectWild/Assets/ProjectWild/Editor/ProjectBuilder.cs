using System.IO;
using ProjectWild.Creatures;
using ProjectWild.Player;
using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace ProjectWild.EditorTools
{
    /// <summary>
    /// Generates every asset the game needs from code, so nothing is hand edited YAML.
    /// Menu: Project Wild > Build Everything. Safe to run again: existing tuning assets are kept,
    /// generated scenes and prefabs are rebuilt.
    /// </summary>
    public static class ProjectBuilder
    {
        public const string Root = "Assets/ProjectWild/Generated";

        [MenuItem("Project Wild/Build Everything")]
        public static void BuildEverything()
        {
            Folder("Materials"); Folder("Config"); Folder("Creatures"); Folder("Prefabs"); Folder("Scenes"); Folder("Meshes");
            ConfigureProject();
            var movement = Asset<MovementConfig>("Config/Movement.asset", _ => { });
            var overlay = Material("Overlay", "ProjectWild/Overlay", Color.clear);
            var creatures = CreatureFactory.Build();
            var player = PlayerFactory.Build(movement, overlay, creatures[0]);

            MovementLabBuilder.Build(player, creatures);
            LostJungleBuilder.Build(player, creatures);
            FrostfallBuilder.Build(player, creatures);
            LobbyBuilder.Build(player, creatures);

            // The lobby is first, so the game starts there and the maps load from its kiosks.
            EditorBuildSettings.scenes = new[]
            {
                new EditorBuildSettingsScene(Root + "/Scenes/Lobby.unity", true),
                new EditorBuildSettingsScene(Root + "/Scenes/LostJungle.unity", true),
                new EditorBuildSettingsScene(Root + "/Scenes/MovementLab.unity", true),
                new EditorBuildSettingsScene(Root + "/Scenes/Frostfall.unity", true)
            };
            AssetDatabase.SaveAssets();
            Debug.Log("Project Wild built. Now enable OpenXR for Android: see docs/SETUP.md, step 4.");
        }

        /// <summary>The real build: the lobby plus every map it can load.</summary>
        [MenuItem("Project Wild/Build APK/Game (lobby and all maps)")]
        public static void BuildGameApk()
        {
            Directory.CreateDirectory("Builds");
            var scenes = new[] { "Lobby", "LostJungle", "Frostfall", "MovementLab" };
            for (int i = 0; i < scenes.Length; i++) scenes[i] = Root + "/Scenes/" + scenes[i] + ".unity";
            var report = BuildPipeline.BuildPlayer(scenes, "Builds/ProjectWild.apk", BuildTarget.Android, BuildOptions.None);
            Debug.Log("APK build: " + report.summary.result);
        }

        [MenuItem("Project Wild/Build APK/Lost Jungle")]
        public static void BuildJungleApk() => BuildApk("LostJungle");

        [MenuItem("Project Wild/Build APK/Frostfall")]
        public static void BuildFrostfallApk() => BuildApk("Frostfall");

        [MenuItem("Project Wild/Build APK/Movement Lab")]
        public static void BuildLabApk() => BuildApk("MovementLab");

        static void BuildApk(string scene)
        {
            Directory.CreateDirectory("Builds");
            var report = BuildPipeline.BuildPlayer(new[] { Root + "/Scenes/" + scene + ".unity" },
                "Builds/ProjectWild-" + scene + ".apk", BuildTarget.Android, BuildOptions.None);
            Debug.Log("APK build: " + report.summary.result);
        }

        static void ConfigureProject()
        {
            PlayerSettings.companyName = "Project Wild";
            PlayerSettings.productName = "Project Wild";
            PlayerSettings.colorSpace = ColorSpace.Linear;
            PlayerSettings.SetApplicationIdentifier(UnityEditor.Build.NamedBuildTarget.Android, "com.projectwild.game");
            PlayerSettings.SetScriptingBackend(UnityEditor.Build.NamedBuildTarget.Android, ScriptingImplementation.IL2CPP);
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            PlayerSettings.Android.minSdkVersion = (AndroidSdkVersions)32;
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.Android, false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.Android, new[] { GraphicsDeviceType.Vulkan });
            EditorUserBuildSettings.androidBuildSubtarget = MobileTextureSubtarget.ASTC;

            var urp = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(Root + "/Config/QuestURP.asset");
            if (urp == null)
            {
                var renderer = ScriptableObject.CreateInstance<UniversalRendererData>();
                AssetDatabase.CreateAsset(renderer, Root + "/Config/QuestRenderer.asset");
                urp = UniversalRenderPipelineAsset.Create(renderer);
                urp.msaaSampleCount = 4;
                urp.supportsHDR = false;
                urp.shadowDistance = 0f; // lighting is per vertex; no realtime shadows yet
                AssetDatabase.CreateAsset(urp, Root + "/Config/QuestURP.asset");
            }
            GraphicsSettings.defaultRenderPipeline = urp;
            QualitySettings.renderPipeline = urp;
        }

        static void Folder(string name)
        {
            if (!AssetDatabase.IsValidFolder(Root)) AssetDatabase.CreateFolder("Assets/ProjectWild", "Generated");
            if (!AssetDatabase.IsValidFolder(Root + "/" + name)) AssetDatabase.CreateFolder(Root, name);
        }

        /// <summary>Loads an asset, creating and initialising it only the first time.</summary>
        public static T Asset<T>(string path, System.Action<T> initialise) where T : ScriptableObject
        {
            var asset = AssetDatabase.LoadAssetAtPath<T>(Root + "/" + path);
            if (asset != null) return asset;
            asset = ScriptableObject.CreateInstance<T>();
            initialise(asset);
            AssetDatabase.CreateAsset(asset, Root + "/" + path);
            return asset;
        }

        public static Material Material(string name, string shaderName, Color color, float glow = 0f, float rim = 0.15f,
            float sway = 0f, float flow = 0f, float fog = 1f)
        {
            string path = Root + "/Materials/" + name + ".mat";
            var material = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (material != null) return material; // delete the Materials folder to regenerate looks
            var shader = Shader.Find(shaderName);
            if (shader == null) throw new System.InvalidOperationException("Missing shader " + shaderName);
            material = new Material(shader) { enableInstancing = true };
            if (material.HasProperty("_BaseColor")) material.SetColor("_BaseColor", color);
            else material.SetColor("_Color", color);
            if (material.HasProperty("_Glow")) material.SetFloat("_Glow", glow);
            if (material.HasProperty("_Rim")) material.SetFloat("_Rim", rim);
            if (material.HasProperty("_Sway")) material.SetFloat("_Sway", sway);
            if (material.HasProperty("_Flow")) material.SetFloat("_Flow", flow);
            if (material.HasProperty("_Fog")) material.SetFloat("_Fog", fog);
            AssetDatabase.CreateAsset(material, path);
            return material;
        }

        public static Material Stylized(string name, string hex, float glow = 0f, float rim = 0.15f,
            float sway = 0f, float flow = 0f, float fog = 1f)
        {
            ColorUtility.TryParseHtmlString(hex, out Color color);
            return Material(name, "ProjectWild/Stylized", color, glow, rim, sway, flow, fog);
        }

        public static Mesh SaveMesh(Mesh mesh, string name)
        {
            string path = Root + "/Meshes/" + name + ".asset";
            var existing = AssetDatabase.LoadAssetAtPath<Mesh>(path);
            if (existing != null) AssetDatabase.DeleteAsset(path);
            AssetDatabase.CreateAsset(mesh, path);
            return mesh;
        }
    }
}
