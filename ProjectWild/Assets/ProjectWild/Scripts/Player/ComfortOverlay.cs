using UnityEngine;

namespace ProjectWild.Player
{
    /// <summary>Movement vignette and respawn fade, drawn as a ring and a quad in front of the eyes.</summary>
    public class ComfortOverlay : MonoBehaviour
    {
        public Material material; // WildOverlay shader
        public float startSpeed = 2.5f;
        public float fullSpeed = 7f;

        static readonly int ColorId = Shader.PropertyToID("_Color");
        MeshRenderer ring, fade;
        Material ringMaterial, fadeMaterial;
        float vignette, fadeAmount;

        void Awake()
        {
            if (material == null) { Debug.LogWarning("ComfortOverlay: no material, overlay disabled.", this); enabled = false; return; }
            ringMaterial = new Material(material);
            fadeMaterial = new Material(material);
            ring = Create("Vignette", RingMesh(0.16f, 0.3f, 1.2f, 48), ringMaterial);
            fade = Create("Fade", RingMesh(0f, 0f, 1.2f, 16), fadeMaterial);
        }

        MeshRenderer Create(string name, Mesh mesh, Material m)
        {
            var go = new GameObject(name);
            go.transform.SetParent(transform, false);
            go.transform.localPosition = new Vector3(0f, 0f, 0.3f);
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            var r = go.AddComponent<MeshRenderer>();
            r.sharedMaterial = m;
            r.enabled = false;
            return r;
        }

        // Transparent at the inner radius, opaque from the middle radius outwards.
        static Mesh RingMesh(float inner, float middle, float outer, int segments)
        {
            var vertices = new Vector3[segments * 3];
            var colors = new Color[segments * 3];
            var triangles = new int[segments * 12];
            for (int i = 0; i < segments; i++)
            {
                float a = i * Mathf.PI * 2f / segments;
                var d = new Vector3(Mathf.Cos(a), Mathf.Sin(a), 0f);
                vertices[i * 3] = d * inner;
                vertices[i * 3 + 1] = d * middle;
                vertices[i * 3 + 2] = d * outer;
                colors[i * 3] = new Color(1, 1, 1, inner > 0f ? 0f : 1f);
                colors[i * 3 + 1] = colors[i * 3 + 2] = Color.white;
                int n = (i + 1) % segments;
                int t = i * 12;
                for (int band = 0; band < 2; band++, t += 6)
                {
                    int p = i * 3 + band, q = n * 3 + band;
                    triangles[t] = p; triangles[t + 1] = q; triangles[t + 2] = p + 1;
                    triangles[t + 3] = q; triangles[t + 4] = q + 1; triangles[t + 5] = p + 1;
                }
            }
            var mesh = new Mesh { name = "Ring", vertices = vertices, colors = colors, triangles = triangles };
            mesh.RecalculateBounds();
            return mesh;
        }

        public void FadeFromBlack() => fadeAmount = 1f;

        public void Tick(float speed, bool vignetteEnabled)
        {
            if (!enabled) return;
            float target = vignetteEnabled ? Mathf.InverseLerp(startSpeed, fullSpeed, speed) * 0.9f : 0f;
            vignette = Mathf.MoveTowards(vignette, target, Time.deltaTime * 2.5f);
            fadeAmount = Mathf.MoveTowards(fadeAmount, 0f, Time.deltaTime * 2f);
            Set(ring, ringMaterial, vignette);
            Set(fade, fadeMaterial, fadeAmount);
        }

        static void Set(MeshRenderer r, Material m, float alpha)
        {
            r.enabled = alpha > 0.01f;
            if (r.enabled) m.SetColor(ColorId, new Color(0f, 0f, 0f, alpha));
        }

        void OnDestroy()
        {
            Destroy(ringMaterial);
            Destroy(fadeMaterial);
        }
    }
}
