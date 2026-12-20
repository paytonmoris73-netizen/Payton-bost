using UnityEngine;

namespace FlipWorld.Level
{
    public class Collectible : MonoBehaviour
    {
        [SerializeField] private float rotationSpeed = 90f;
        [SerializeField] private float bobAmplitude = 0.3f;
        [SerializeField] private float bobFrequency = 1.5f;
        [SerializeField] private ParticleSystem collectEffect;
        [SerializeField] private AudioClip collectSound;

        private Vector3 _startPosition;
        private float _bobOffset;

        private void Start()
        {
            _startPosition = transform.position;
            _bobOffset = Random.value * Mathf.PI * 2f;
        }

        private void Update()
        {
            transform.Rotate(Vector3.up, rotationSpeed * Time.deltaTime, Space.World);
            float bob = Mathf.Sin((Time.time + _bobOffset) * bobFrequency * Mathf.PI * 2f) * bobAmplitude;
            transform.position = _startPosition + Vector3.up * bob;
        }

        private void OnTriggerEnter(Collider other)
        {
            if (!other.CompareTag("Player")) return;

            LevelManager.Instance?.AddCollectible();

            if (collectEffect != null)
            {
                var fx = Instantiate(collectEffect, transform.position, Quaternion.identity);
                fx.Play();
                Destroy(fx.gameObject, fx.main.duration + 1f);
            }

            if (collectSound != null)
                AudioSource.PlayClipAtPoint(collectSound, transform.position);

            Destroy(gameObject);
        }
    }
}
