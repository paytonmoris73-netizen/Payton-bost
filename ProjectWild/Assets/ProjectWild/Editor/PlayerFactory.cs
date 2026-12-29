using ProjectWild.Creatures;
using ProjectWild.Player;
using ProjectWild.World;
using UnityEditor;
using UnityEngine;

namespace ProjectWild.EditorTools
{
    /// <summary>Builds the local player prefab.</summary>
    public static class PlayerFactory
    {
        public static GameObject Build(MovementConfig movement, Material overlayMaterial, CreatureDefinition first)
        {
            var root = new GameObject("WildPlayer");
            var controller = root.AddComponent<VRPlayerController>(); // pulls in locomotion, climbing, jumping, physics
            root.GetComponent<PlayerLocomotion>().config = movement;
            root.AddComponent<VoiceLevel>();   // reads the mic; drives the voice-reactive faces

            var head = new GameObject("Head") { tag = "MainCamera" };
            head.transform.SetParent(root.transform, false);
            var camera = head.AddComponent<Camera>();
            camera.nearClipPlane = 0.05f;
            camera.farClipPlane = 400f;
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = new Color(0.45f, 0.68f, 0.9f);
            head.AddComponent<AudioListener>();
            var overlay = head.AddComponent<ComfortOverlay>();
            overlay.material = overlayMaterial;

            controller.head = head.transform;
            controller.overlay = overlay;
            controller.leftHand = Hand(root.transform, true);
            controller.rightHand = Hand(root.transform, false);

            var boundary = new GameObject("PlayBoundary");
            boundary.transform.SetParent(root.transform, false);
            var line = boundary.AddComponent<LineRenderer>();
            line.widthMultiplier = 0.02f;
            line.sharedMaterial = ProjectBuilder.Stylized("Boundary", "#FFD24A", 1f);
            boundary.AddComponent<PlayBoundary>().head = head.transform;

            var prefab = PrefabUtility.SaveAsPrefabAsset(root, ProjectBuilder.Root + "/Prefabs/WildPlayer.prefab");
            Object.DestroyImmediate(root);
            return prefab;
        }

        static VRHandController Hand(Transform root, bool left)
        {
            var go = new GameObject(left ? "LeftHand" : "RightHand");
            go.transform.SetParent(root, false);
            var hand = go.AddComponent<VRHandController>();
            hand.isLeft = left;
            // The paw is added at runtime to match the chosen creature. No colliders: the engine sweeps it.
            var visual = new GameObject("Visual");
            visual.transform.SetParent(go.transform, false);
            hand.visual = visual.transform;
            return hand;
        }
    }
}
