using UnityEngine;
using FlipWorld.Core;

namespace FlipWorld.Level
{
    public class GravityZone : MonoBehaviour
    {
        [SerializeField] private GravityAxis zoneGravity = GravityAxis.Up;
        [SerializeField] private bool autoFlipOnEnter = true;

        private void OnTriggerEnter(Collider other)
        {
            if (!other.CompareTag("Player")) return;
            if (!autoFlipOnEnter) return;

            var transition = other.GetComponent<GravityTransitionSystem>();
            transition?.TryFlipGravity(zoneGravity);
        }

        private void OnDrawGizmos()
        {
            Gizmos.color = new Color(0.5f, 0f, 1f, 0.25f);
            BoxCollider box = GetComponent<BoxCollider>();
            if (box != null)
            {
                Gizmos.matrix = transform.localToWorldMatrix;
                Gizmos.DrawCube(box.center, box.size);
                Gizmos.DrawWireCube(box.center, box.size);
            }

            Vector3 dir = GravityDirectionHelper.ToVector(zoneGravity);
            Gizmos.color = Color.magenta;
            Gizmos.matrix = Matrix4x4.identity;
            Gizmos.DrawRay(transform.position, dir * 2f);
        }
    }
}
