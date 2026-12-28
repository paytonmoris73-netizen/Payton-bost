using System;
using ProjectWild.Player;
using UnityEngine;

namespace ProjectWild.UI
{
    /// <summary>A physical button pressed by poking it with a hand.</summary>
    public class WorldButton : MonoBehaviour
    {
        const float Radius = 0.07f;

        VRPlayerController player;
        Action pressed;
        TextMesh label;
        bool armed;

        public static WorldButton Create(Transform parent, Vector3 position, string text, Material material,
            Mesh mesh, VRPlayerController player, Action onPressed)
        {
            var go = new GameObject("Button " + text);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = position;

            var face = new GameObject("Face");
            face.transform.SetParent(go.transform, false);
            face.transform.localScale = new Vector3(0.36f, 0.09f, 0.03f);
            face.AddComponent<MeshFilter>().sharedMesh = mesh;
            face.AddComponent<MeshRenderer>().sharedMaterial = material;

            var button = go.AddComponent<WorldButton>();
            button.label = Label(go.transform, new Vector3(0f, 0f, -0.02f), text);
            button.player = player;
            button.pressed = onPressed;
            return button;
        }

        public static TextMesh Label(Transform parent, Vector3 position, string text)
        {
            var go = new GameObject("Label");
            go.transform.SetParent(parent, false);
            go.transform.localPosition = position;
            var mesh = go.AddComponent<TextMesh>();
            var font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            mesh.font = font;
            if (font != null) go.GetComponent<MeshRenderer>().sharedMaterial = font.material;
            mesh.anchor = TextAnchor.MiddleCenter;
            mesh.alignment = TextAlignment.Center;
            mesh.fontSize = 64;
            mesh.characterSize = 0.006f;
            mesh.text = text;
            return mesh;
        }

        public void SetText(string text) { if (label != null) label.text = text; }

        void OnEnable() => armed = false; // a hand already inside must leave before it can press

        void Update()
        {
            if (player == null) return;
            bool touching = Touching(player.leftHand) || Touching(player.rightHand);
            if (!touching) armed = true;
            else if (armed)
            {
                armed = false;
                pressed?.Invoke();
            }
        }

        bool Touching(VRHandController hand)
        {
            if (hand == null || hand.visual == null || !hand.Tracked) return false;
            Vector3 local = transform.InverseTransformPoint(hand.visual.position);
            return Mathf.Abs(local.x) < 0.18f + Radius * 0.5f && Mathf.Abs(local.y) < 0.045f + Radius * 0.3f
                   && Mathf.Abs(local.z) < Radius;
        }
    }
}
