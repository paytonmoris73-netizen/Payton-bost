using System;
using UnityEngine;

namespace ProjectWild.Player
{
    public enum TurnMode { Off, Snap, Smooth }

    /// <summary>Per player comfort options, saved on the headset.</summary>
    [Serializable]
    public class ComfortSettings
    {
        const string Key = "wild.comfort";

        public TurnMode turnMode = TurnMode.Snap;
        public float snapDegrees = 45f;
        public float smoothDegreesPerSecond = 90f;
        public float sensitivity = 1f;
        public bool vignette = true;

        public event Action Changed;

        public static ComfortSettings Load()
        {
            var s = new ComfortSettings();
            if (PlayerPrefs.HasKey(Key)) JsonUtility.FromJsonOverwrite(PlayerPrefs.GetString(Key), s);
            return s;
        }

        public void Save()
        {
            PlayerPrefs.SetString(Key, JsonUtility.ToJson(this));
            PlayerPrefs.Save();
            Changed?.Invoke();
        }
    }
}
