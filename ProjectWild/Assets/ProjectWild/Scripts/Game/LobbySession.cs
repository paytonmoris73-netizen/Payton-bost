using UnityEngine;
using UnityEngine.SceneManagement;

namespace ProjectWild.Game
{
    /// <summary>
    /// What the player picked in the lobby: a mode and a map. The choice survives the scene load
    /// through PlayerPrefs, so the map can read it. There is no online play, so nothing is sent anywhere.
    /// </summary>
    public class LobbySession : MonoBehaviour
    {
        const string ModeKey = "wild.mode";
        const string MapKey = "wild.map";

        public GameModeDefinition[] modes;
        public TextMesh readout;

        public GameModeDefinition Mode { get; private set; }
        public string Map { get; private set; }

        /// <summary>The mode the last lobby Play chose, for a map scene to read. Empty before any choice.</summary>
        public static string ChosenMode => PlayerPrefs.GetString(ModeKey, "");

        void Start()
        {
            Map = PlayerPrefs.GetString(MapKey, "");
            string wanted = PlayerPrefs.GetString(ModeKey, "");
            if (modes != null)
                foreach (var m in modes)
                    if (m != null && m.key == wanted) Mode = m;
            if (Mode == null && modes != null && modes.Length > 0) Mode = modes[0];
            Show();
        }

        public void SelectMode(GameModeDefinition mode)
        {
            if (mode == null) return;
            Mode = mode;
            PlayerPrefs.SetString(ModeKey, mode.key);
            Show();
        }

        public void SelectMap(string scene)
        {
            Map = scene;
            PlayerPrefs.SetString(MapKey, scene);
            Show();
        }

        /// <summary>Loads the chosen map. Does nothing without a map, rather than guessing one.</summary>
        public void Play(GameModeDefinition mode)
        {
            SelectMode(mode);
            if (string.IsNullOrEmpty(Map))
            {
                if (readout != null) readout.text = "Pick a map first - the boards are to the south";
                return;
            }
            PlayerPrefs.Save();
            SceneManager.LoadScene(Map);
        }

        void Show()
        {
            if (readout == null) return;
            string mode = Mode != null ? Mode.displayName : "-";
            string map = string.IsNullOrEmpty(Map) ? "pick a map" : Map;
            readout.text = mode + "   /   " + map + "\nno online play yet: this starts a solo round";
        }
    }
}
