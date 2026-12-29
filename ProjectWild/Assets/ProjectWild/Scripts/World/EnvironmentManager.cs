using ProjectWild.Player;
using UnityEngine;

namespace ProjectWild.World
{
    /// <summary>Wires the scene together and applies frame rate and atmosphere settings.</summary>
    public class EnvironmentManager : MonoBehaviour
    {
        public VRPlayerController player;
        public LaunchPad[] launchPads;
        public Color fogColor = new Color(0.62f, 0.8f, 0.82f);
        public float fogStart = 30f;
        public float fogEnd = 130f;
        public float preferredRefreshRate = 72f;

        void Start()
        {
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogColor = fogColor;
            RenderSettings.fogStartDistance = fogStart;
            RenderSettings.fogEndDistance = fogEnd;
            // The headset paces frames; vsync and targetFrameRate are ignored in XR.
            QualitySettings.vSyncCount = 0;
            Time.fixedDeltaTime = 1f / preferredRefreshRate;
            if (player == null) { Debug.LogWarning("EnvironmentManager: no player assigned.", this); return; }
            if (launchPads != null)
                foreach (var pad in launchPads)
                    if (pad != null) pad.Bind(player);
        }
    }
}
