using UnityEngine;
using UnityEngine.SceneManagement;
using System;

namespace FlipWorld.Level
{
    public class LevelManager : MonoBehaviour
    {
        public static LevelManager Instance { get; private set; }

        [SerializeField] private Transform playerSpawnPoint;
        [SerializeField] private float killPlaneY = -50f;

        private Transform _player;
        private Checkpoint _lastCheckpoint;
        private int _collectiblesGathered;
        private float _levelTimer;
        private bool _levelActive;

        public int CollectiblesGathered => _collectiblesGathered;
        public float LevelTimer => _levelTimer;
        public bool LevelActive => _levelActive;

        public event Action OnLevelComplete;
        public event Action OnPlayerRespawn;
        public event Action<int> OnCollectibleGathered;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
        }

        private void Start()
        {
            _player = GameObject.FindGameObjectWithTag("Player")?.transform;
            StartLevel();
        }

        private void Update()
        {
            if (!_levelActive || _player == null) return;

            _levelTimer += Time.deltaTime;

            if (_player.position.y < killPlaneY)
                RespawnPlayer();
        }

        public void StartLevel()
        {
            _levelActive = true;
            _levelTimer = 0f;
            _collectiblesGathered = 0;
            _lastCheckpoint = null;
        }

        public void SetCheckpoint(Checkpoint checkpoint)
        {
            _lastCheckpoint = checkpoint;
        }

        public void AddCollectible()
        {
            _collectiblesGathered++;
            OnCollectibleGathered?.Invoke(_collectiblesGathered);
        }

        public void CompleteLevelTrigger()
        {
            _levelActive = false;
            OnLevelComplete?.Invoke();
        }

        public void RespawnPlayer()
        {
            if (_player == null) return;

            Vector3 spawnPos;
            Quaternion spawnRot;

            if (_lastCheckpoint != null)
            {
                spawnPos = _lastCheckpoint.SpawnPosition;
                spawnRot = _lastCheckpoint.SpawnRotation;
            }
            else if (playerSpawnPoint != null)
            {
                spawnPos = playerSpawnPoint.position;
                spawnRot = playerSpawnPoint.rotation;
            }
            else
            {
                spawnPos = Vector3.up * 2f;
                spawnRot = Quaternion.identity;
            }

            Rigidbody rb = _player.GetComponent<Rigidbody>();
            if (rb != null) rb.linearVelocity = Vector3.zero;

            var gravity = _player.GetComponent<Core.GravityController>();
            if (gravity != null) gravity.SetGravityAxis(Core.GravityAxis.Down, true);

            _player.position = spawnPos;
            _player.rotation = spawnRot;

            OnPlayerRespawn?.Invoke();
        }

        public void RestartLevel()
        {
            SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
        }
    }
}
