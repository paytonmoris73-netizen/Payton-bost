using UnityEngine;
using System.Collections.Generic;

namespace FlipWorld.Audio
{
    public class AudioManager : MonoBehaviour
    {
        public static AudioManager Instance { get; private set; }

        [Header("Sources")]
        [SerializeField] private AudioSource musicSource;
        [SerializeField] private AudioSource sfxSource;
        [SerializeField] private int sfxPoolSize = 8;

        [Header("Clips")]
        [SerializeField] private AudioClip jumpClip;
        [SerializeField] private AudioClip landClip;
        [SerializeField] private AudioClip gravityFlipClip;
        [SerializeField] private AudioClip dashClip;
        [SerializeField] private AudioClip collectClip;
        [SerializeField] private AudioClip checkpointClip;
        [SerializeField] private AudioClip levelCompleteClip;

        private List<AudioSource> _sfxPool;
        private int _poolIndex;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);

            InitSfxPool();
        }

        private void InitSfxPool()
        {
            _sfxPool = new List<AudioSource>();
            for (int i = 0; i < sfxPoolSize; i++)
            {
                var source = gameObject.AddComponent<AudioSource>();
                source.playOnAwake = false;
                source.spatialBlend = 0f;
                _sfxPool.Add(source);
            }
        }

        public void PlaySfx(AudioClip clip, float volume = 1f, float pitch = 1f)
        {
            if (clip == null) return;

            var source = _sfxPool[_poolIndex];
            _poolIndex = (_poolIndex + 1) % _sfxPool.Count;

            source.clip = clip;
            source.volume = volume;
            source.pitch = pitch;
            source.Play();
        }

        public void PlayJump() => PlaySfx(jumpClip);
        public void PlayLand() => PlaySfx(landClip, 0.7f);
        public void PlayGravityFlip() => PlaySfx(gravityFlipClip);
        public void PlayDash() => PlaySfx(dashClip);
        public void PlayCollect() => PlaySfx(collectClip);
        public void PlayCheckpoint() => PlaySfx(checkpointClip);
        public void PlayLevelComplete() => PlaySfx(levelCompleteClip);

        public void SetMusicVolume(float v) { if (musicSource) musicSource.volume = v; }
        public void SetSfxVolume(float v) { foreach (var s in _sfxPool) s.volume = v; }
    }
}
