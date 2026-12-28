using ProjectWild.Core;
using UnityEngine;

namespace ProjectWild.Player
{
    /// <summary>Owns the simulator and applies per player preferences to a private copy of the tuning.</summary>
    [RequireComponent(typeof(PlayerPhysics))]
    public class PlayerLocomotion : MonoBehaviour
    {
        public MovementConfig config;

        public LocomotionSimulator Simulator { get; private set; }

        float baseSensitivity = 1f;

        public LocomotionSimulator Initialise(Vector3 head, ComfortSettings comfort)
        {
            // Copy, so menu changes never write back into the shared asset.
            var settings = new LocomotionSettings();
            if (config != null) JsonUtility.FromJsonOverwrite(JsonUtility.ToJson(config.settings), settings);
            else Debug.LogWarning("PlayerLocomotion: no MovementConfig assigned, using defaults.", this);
            baseSensitivity = settings.sensitivity;
            Simulator = new LocomotionSimulator(settings, GetComponent<PlayerPhysics>(), head);
            Apply(comfort);
            return Simulator;
        }

        public void Apply(ComfortSettings comfort)
        {
            if (Simulator != null) Simulator.settings.sensitivity = baseSensitivity * comfort.sensitivity;
        }
    }
}
