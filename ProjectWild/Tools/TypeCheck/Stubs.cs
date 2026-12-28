// Stand-ins for APIs that are not on NuGet. They declare only what the project calls.
using System;
using UnityEngine;

namespace UnityEngine.XR.Hands
{
    public enum XRHandJointID { Palm, IndexTip, MiddleTip, RingTip, LittleTip }
    public struct XRHandJoint { public bool TryGetPose(out Pose pose) { pose = default; return false; } }
    public struct XRHand { public bool isTracked => false; public XRHandJoint GetJoint(XRHandJointID id) => default; }
    public class XRHandSubsystem : ISubsystem
    {
        public bool running => false;
        public void Start() { } public void Stop() { } public void Destroy() { }
        public XRHand leftHand => default;
        public XRHand rightHand => default;
    }
}
namespace UnityEngine.Rendering.Universal
{
    public class ScriptableRendererData : ScriptableObject { }
    public class UniversalRendererData : ScriptableRendererData { }
    public class UniversalRenderPipelineAsset : UnityEngine.Rendering.RenderPipelineAsset
    {
        public int msaaSampleCount; public bool supportsHDR; public float shadowDistance;
        public static UniversalRenderPipelineAsset Create(ScriptableRendererData data) => null;
        public override UnityEngine.Rendering.RenderPipeline CreatePipeline() => null;
    }
}
namespace UnityEditor
{
    using UnityEngine.Rendering;
    public class MenuItemAttribute : Attribute { public MenuItemAttribute(string path) { } }
    public enum BuildTarget { Android }
    public enum BuildOptions { None }
    public enum ScriptingImplementation { IL2CPP }
    public enum AndroidArchitecture { ARM64 }
    public enum AndroidSdkVersions { }
    public enum MobileTextureSubtarget { ASTC }
    [Flags] public enum StaticEditorFlags { BatchingStatic = 1, OccluderStatic = 2, OccludeeStatic = 4 }
    public static class PlayerSettings
    {
        public static string companyName, productName; public static ColorSpace colorSpace;
        public static void SetApplicationIdentifier(Build.NamedBuildTarget t, string id) { }
        public static void SetScriptingBackend(Build.NamedBuildTarget t, ScriptingImplementation s) { }
        public static void SetUseDefaultGraphicsAPIs(BuildTarget t, bool v) { }
        public static void SetGraphicsAPIs(BuildTarget t, GraphicsDeviceType[] apis) { }
        public static class Android { public static AndroidArchitecture targetArchitectures; public static AndroidSdkVersions minSdkVersion; }
    }
    public static class EditorUserBuildSettings { public static MobileTextureSubtarget androidBuildSubtarget; }
    public class EditorBuildSettingsScene { public EditorBuildSettingsScene(string p, bool e) { } }
    public static class EditorBuildSettings { public static EditorBuildSettingsScene[] scenes; }
    public static class BuildPipeline
    {
        public static Build.Reporting.BuildReport BuildPlayer(string[] s, string p, BuildTarget t, BuildOptions o) => null;
    }
    public static class AssetDatabase
    {
        public static void SaveAssets() { }
        public static T LoadAssetAtPath<T>(string p) where T : UnityEngine.Object => null;
        public static void CreateAsset(UnityEngine.Object o, string p) { }
        public static bool DeleteAsset(string p) => true;
        public static bool IsValidFolder(string p) => true;
        public static string CreateFolder(string a, string b) => null;
    }
    public static class PrefabUtility
    {
        public static GameObject SaveAsPrefabAsset(GameObject g, string p) => g;
        public static UnityEngine.Object InstantiatePrefab(UnityEngine.Object o) => o;
    }
    public static class GameObjectUtility { public static void SetStaticEditorFlags(GameObject g, StaticEditorFlags f) { } }
    public static class StaticOcclusionCulling { public static bool Compute() => true; }
}
namespace UnityEditor.Build { public struct NamedBuildTarget { public static NamedBuildTarget Android => default; } }
namespace UnityEditor.Build.Reporting
{
    public class BuildReport { public BuildSummary summary; }
    public struct BuildSummary { public int result; }
}
namespace UnityEditor.SceneManagement
{
    using UnityEngine.SceneManagement;
    public enum NewSceneSetup { EmptyScene }
    public enum NewSceneMode { Single }
    public static class EditorSceneManager
    {
        public static Scene NewScene(NewSceneSetup s, NewSceneMode m) => default;
        public static Scene GetActiveScene() => default;
        public static bool SaveScene(Scene s, string p) => true;
    }
}
