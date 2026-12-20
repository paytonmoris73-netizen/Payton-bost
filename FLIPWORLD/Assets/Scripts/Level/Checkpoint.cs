using UnityEngine;

namespace FlipWorld.Level
{
    public class Checkpoint : MonoBehaviour
    {
        [SerializeField] private Transform spawnPoint;
        [SerializeField] private ParticleSystem activationEffect;
        [SerializeField] private Renderer flagRenderer;
        [SerializeField] private Color activeColor = new Color(0.2f, 0.9f, 0.3f);

        private bool _activated;
        private Color _originalColor;

        public Vector3 SpawnPosition => spawnPoint != null ? spawnPoint.position : transform.position + Vector3.up;
        public Quaternion SpawnRotation => spawnPoint != null ? spawnPoint.rotation : transform.rotation;

        private void Start()
        {
            if (flagRenderer != null)
                _originalColor = flagRenderer.material.color;
        }

        private void OnTriggerEnter(Collider other)
        {
            if (_activated) return;
            if (!other.CompareTag("Player")) return;

            _activated = true;
            LevelManager.Instance?.SetCheckpoint(this);

            if (activationEffect != null) activationEffect.Play();
            if (flagRenderer != null) flagRenderer.material.color = activeColor;
        }
    }
}
