using UnityEngine;

namespace ProjectWild.UI
{
    /// <summary>Opened with the left controller's menu button, in front of the player.</summary>
    public class PauseMenu : MenuPanel
    {
        public SettingsMenu settings;

        void Start()
        {
            // Panels start inactive in the scene; this object stays active and hides its own buttons.
            if (player != null) player.MenuToggled += Toggle;
            if (!Ready) return;
            Button("Resume", 0, Hide);
            Button("Settings", 1, OpenSettings);
            Button("Recenter", 2, () => { player.Recenter(); Hide(); });
            Button("Respawn", 3, () => { player.Respawn(); Hide(); });
            SetButtons(false);
        }

        void OnDestroy() { if (player != null) player.MenuToggled -= Toggle; }

        bool IsOpen => transform.childCount > 0 && transform.GetChild(0).gameObject.activeSelf;

        void Toggle()
        {
            if (IsOpen || (settings != null && settings.gameObject.activeSelf)) Hide();
            else Show();
        }

        public void Show()
        {
            if (player == null || player.head == null) return;
            if (settings != null) settings.Close();
            Vector3 forward = Vector3.ProjectOnPlane(player.head.forward, Vector3.up).normalized;
            if (forward == Vector3.zero) forward = Vector3.forward;
            transform.SetPositionAndRotation(player.head.position + forward * 0.55f + Vector3.down * 0.05f,
                Quaternion.LookRotation(forward));
            SetButtons(true);
        }

        public void Hide()
        {
            SetButtons(false);
            if (settings != null) settings.Close();
        }

        void OpenSettings()
        {
            if (settings == null) return;
            SetButtons(false);
            settings.Open(transform.position, transform.rotation);
        }

        void SetButtons(bool on)
        {
            for (int i = 0; i < transform.childCount; i++) transform.GetChild(i).gameObject.SetActive(on);
        }

        // Keep the panel within reach if the player moves away from it.
        void Update()
        {
            if (!IsOpen || player == null) return;
            if ((player.head.position - transform.position).sqrMagnitude > 2.25f) Show();
        }
    }
}
