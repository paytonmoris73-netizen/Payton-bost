using ProjectWild.Game;
using UnityEngine;

namespace ProjectWild.UI
{
    /// <summary>A map board in the lobby. A locked map says so and has no button.</summary>
    public class MapBoard : MenuPanel
    {
        public LobbySession session;
        public string mapName = "Frostfall";
        public string sceneName = "Frostfall";
        public string blurb = "";
        public bool built = true;

        void Start()
        {
            if (!Ready) return;
            WorldButton.Label(transform, new Vector3(0f, 0.2f, 0f), mapName).fontSize = 80;
            if (blurb.Length > 0) WorldButton.Label(transform, new Vector3(0f, 0.1f, 0f), blurb).characterSize = 0.004f;
            if (built && session != null) Button("CHOOSE", 1, () => session.SelectMap(sceneName));
            else WorldButton.Label(transform, new Vector3(0f, -0.08f, 0f), "not built yet");
        }
    }
}
