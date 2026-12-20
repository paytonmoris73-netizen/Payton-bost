using UnityEngine;

namespace FlipWorld.Systems
{
    [System.Serializable]
    public class GameSettings
    {
        public float musicVolume = 0.8f;
        public float sfxVolume = 1.0f;
        public int qualityLevel = 1;
        public float cameraSensitivity = 1.0f;
        public bool invertCameraY = false;
        public bool vibrationEnabled = true;
        public int targetFrameRate = 60;
    }

    public class SettingsManager : MonoBehaviour
    {
        public static SettingsManager Instance { get; private set; }

        private const string SettingsKey = "flipworld_settings";
        private GameSettings _settings;

        public GameSettings Settings => _settings;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);

            LoadSettings();
            ApplySettings();
        }

        public void SaveSettings()
        {
            string json = JsonUtility.ToJson(_settings);
            PlayerPrefs.SetString(SettingsKey, json);
            PlayerPrefs.Save();
        }

        public void LoadSettings()
        {
            if (PlayerPrefs.HasKey(SettingsKey))
            {
                string json = PlayerPrefs.GetString(SettingsKey);
                _settings = JsonUtility.FromJson<GameSettings>(json);
            }
            else
            {
                _settings = new GameSettings();
            }
        }

        public void ApplySettings()
        {
            Application.targetFrameRate = _settings.targetFrameRate;
            QualitySettings.SetQualityLevel(_settings.qualityLevel);

            var audio = Audio.AudioManager.Instance;
            if (audio != null)
            {
                audio.SetMusicVolume(_settings.musicVolume);
                audio.SetSfxVolume(_settings.sfxVolume);
            }
        }

        public void SetQuality(int level)
        {
            _settings.qualityLevel = Mathf.Clamp(level, 0, 2);
            QualitySettings.SetQualityLevel(_settings.qualityLevel);
            SaveSettings();
        }

        public void SetTargetFrameRate(int fps)
        {
            _settings.targetFrameRate = fps;
            Application.targetFrameRate = fps;
            SaveSettings();
        }
    }
}
