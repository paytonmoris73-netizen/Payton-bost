using ProjectWild.Player;

namespace ProjectWild.UI
{
    /// <summary>Comfort and movement preferences.</summary>
    public class SettingsMenu : MenuPanel
    {
        public PauseMenu pause;
        WorldButton turn, snap, sensitivity, vignette;

        void Start()
        {
            if (!Ready) return;
            turn = Button("", 0, () => Change(c => c.turnMode = (TurnMode)(((int)c.turnMode + 1) % 3)));
            snap = Button("", 1, () => Change(c => c.snapDegrees = c.snapDegrees >= 60f ? 30f : c.snapDegrees + 15f));
            sensitivity = Button("", 2, () => Change(c => c.sensitivity = c.sensitivity >= 1.3f ? 0.8f : c.sensitivity + 0.1f));
            vignette = Button("", 3, () => Change(c => c.vignette = !c.vignette));
            Button("Back", 4, () => { if (pause != null) pause.Show(); });
            Refresh();
        }

        void Change(System.Action<ComfortSettings> edit)
        {
            edit(player.Comfort);
            player.Comfort.Save();
            Refresh();
        }

        void Refresh()
        {
            var c = player.Comfort;
            turn.SetText("Turning: " + c.turnMode);
            snap.SetText("Snap angle: " + c.snapDegrees.ToString("0"));
            sensitivity.SetText("Sensitivity: " + c.sensitivity.ToString("0.0"));
            vignette.SetText("Vignette: " + (c.vignette ? "On" : "Off"));
        }
    }
}
