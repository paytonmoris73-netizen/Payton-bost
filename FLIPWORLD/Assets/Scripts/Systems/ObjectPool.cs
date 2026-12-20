using UnityEngine;
using System.Collections.Generic;

namespace FlipWorld.Systems
{
    public class ObjectPool : MonoBehaviour
    {
        public static ObjectPool Instance { get; private set; }

        [System.Serializable]
        public class PoolEntry
        {
            public string key;
            public GameObject prefab;
            public int initialSize = 10;
        }

        [SerializeField] private PoolEntry[] pools;

        private Dictionary<string, Queue<GameObject>> _poolMap = new();
        private Dictionary<string, GameObject> _prefabMap = new();

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;

            foreach (var entry in pools)
            {
                _prefabMap[entry.key] = entry.prefab;
                _poolMap[entry.key] = new Queue<GameObject>();

                for (int i = 0; i < entry.initialSize; i++)
                {
                    var obj = Instantiate(entry.prefab, transform);
                    obj.SetActive(false);
                    _poolMap[entry.key].Enqueue(obj);
                }
            }
        }

        public GameObject Get(string key, Vector3 position, Quaternion rotation)
        {
            if (!_poolMap.ContainsKey(key)) return null;

            GameObject obj;
            if (_poolMap[key].Count > 0)
            {
                obj = _poolMap[key].Dequeue();
            }
            else
            {
                obj = Instantiate(_prefabMap[key], transform);
            }

            obj.transform.position = position;
            obj.transform.rotation = rotation;
            obj.SetActive(true);
            return obj;
        }

        public void Return(string key, GameObject obj)
        {
            if (!_poolMap.ContainsKey(key))
            {
                Destroy(obj);
                return;
            }

            obj.SetActive(false);
            _poolMap[key].Enqueue(obj);
        }
    }
}
