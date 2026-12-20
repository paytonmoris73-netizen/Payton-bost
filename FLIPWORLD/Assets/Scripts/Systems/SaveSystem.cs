using UnityEngine;
using System.IO;

namespace FlipWorld.Systems
{
    [System.Serializable]
    public class SaveData
    {
        public int lastLevelIndex;
        public int totalCollectibles;
        public float[] bestTimes;
        public string selectedCharacterSkin;
        public bool tutorialComplete;

        public SaveData()
        {
            lastLevelIndex = 0;
            totalCollectibles = 0;
            bestTimes = new float[100];
            selectedCharacterSkin = "default";
            tutorialComplete = false;

            for (int i = 0; i < bestTimes.Length; i++)
                bestTimes[i] = -1f;
        }
    }

    public class SaveSystem : MonoBehaviour
    {
        public static SaveSystem Instance { get; private set; }

        private const string SaveFileName = "flipworld_save.json";
        private SaveData _data;

        public SaveData Data => _data;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);

            Load();
        }

        public void Save()
        {
            string json = JsonUtility.ToJson(_data, true);
            string path = Path.Combine(Application.persistentDataPath, SaveFileName);
            File.WriteAllText(path, json);
        }

        public void Load()
        {
            string path = Path.Combine(Application.persistentDataPath, SaveFileName);

            if (File.Exists(path))
            {
                string json = File.ReadAllText(path);
                _data = JsonUtility.FromJson<SaveData>(json);
            }
            else
            {
                _data = new SaveData();
            }
        }

        public void RecordBestTime(int levelIndex, float time)
        {
            if (levelIndex < 0 || levelIndex >= _data.bestTimes.Length) return;

            if (_data.bestTimes[levelIndex] < 0 || time < _data.bestTimes[levelIndex])
            {
                _data.bestTimes[levelIndex] = time;
                Save();
            }
        }

        public void ResetSave()
        {
            _data = new SaveData();
            Save();
        }
    }
}
