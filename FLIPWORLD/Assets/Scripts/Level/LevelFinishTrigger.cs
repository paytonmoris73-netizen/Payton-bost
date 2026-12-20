using UnityEngine;

namespace FlipWorld.Level
{
    public class LevelFinishTrigger : MonoBehaviour
    {
        [SerializeField] private ParticleSystem finishEffect;

        private void OnTriggerEnter(Collider other)
        {
            if (!other.CompareTag("Player")) return;

            if (finishEffect != null) finishEffect.Play();
            LevelManager.Instance?.CompleteLevelTrigger();
        }
    }
}
