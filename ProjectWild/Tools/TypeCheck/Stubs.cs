// Stand-ins for package APIs (URP, XR Hands). They declare only what the project calls.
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
        #if UNITY_REAL
        protected override UnityEngine.Rendering.RenderPipeline CreatePipeline() => null;
#else
        public override UnityEngine.Rendering.RenderPipeline CreatePipeline() => null;
#endif
    }
}
