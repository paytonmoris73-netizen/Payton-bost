using ProjectWild.Game;
using UnityEngine;

namespace ProjectWild.UI
{
    /// <summary>A mode kiosk in the lobby: the mode's name, what it is, and a PLAY button you poke.</summary>
    public class LobbyKiosk : MenuPanel
    {
        public GameModeDefinition mode;
        public LobbySession session;

        void Start()
        {
            if (!Ready || mode == null || session == null) return;
            WorldButton.Label(transform, new Vector3(0f, 0.26f, 0f), mode.displayName).fontSize = 90;
            WorldButton.Label(transform, new Vector3(0f, 0.14f, 0f), mode.tagline);
            WorldButton.Label(transform, new Vector3(0f, 0.06f, 0f), mode.Status).characterSize = 0.004f;
            Button("PLAY", 1, () => session.Play(mode));
        }
    }
}
