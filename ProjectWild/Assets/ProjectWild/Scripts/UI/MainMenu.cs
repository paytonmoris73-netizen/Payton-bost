using ProjectWild.Game;

namespace ProjectWild.UI
{
    /// <summary>The board at spawn: pick a WILD. Online play is not available yet and says so.</summary>
    public class MainMenu : MenuPanel
    {
        public GameManager game;
        public PauseMenu pause;

        void Start()
        {
            if (!Ready || game == null || game.creatures == null) return;
            WorldButton.Label(transform, new UnityEngine.Vector3(0f, 0.12f, 0f), "PROJECT WILD\nchoose your wild");
            for (int i = 0; i < game.creatures.Length; i++)
            {
                if (game.creatures[i] == null) continue;
                int index = i;
                Button(game.creatures[i].displayName, i, () => game.Choose(index));
            }
            // The only route to settings for players using hand tracking, which has no menu button.
            Button("Settings", game.creatures.Length, () => { if (pause != null) pause.Show(); });
            WorldButton.Label(transform, new UnityEngine.Vector3(0f, -(game.creatures.Length + 1) * 0.11f - 0.03f, 0f),
                "Online play: not yet available");
        }
    }
}
