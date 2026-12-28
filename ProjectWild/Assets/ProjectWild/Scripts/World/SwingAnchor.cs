using ProjectWild.Core;
using UnityEngine;

namespace ProjectWild.World
{
    /// <summary>A hanging vine. The transform is the pivot; the trigger collider is the grab volume.</summary>
    public class SwingAnchor : MonoBehaviour
    {
        [Min(0.5f)] public float length = 4f;
        public SwingInfo Info => new SwingInfo { pivot = transform.position, length = length };

        void OnDrawGizmos()
        {
            Gizmos.color = Color.green;
            Gizmos.DrawLine(transform.position, transform.position + Vector3.down * length);
        }
    }
}
