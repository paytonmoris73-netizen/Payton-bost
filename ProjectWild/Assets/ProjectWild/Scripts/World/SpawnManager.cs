using UnityEngine;

namespace ProjectWild.World
{
    /// <summary>Hands out spawn points in turn. Spawn points are the children of this object.</summary>
    public class SpawnManager : MonoBehaviour
    {
        int next;

        public float LastFacing { get; private set; }

        public void Next(out Vector3 position, out float facing)
        {
            if (transform.childCount == 0)
            {
                Debug.LogWarning("SpawnManager has no spawn points.", this);
                position = transform.position;
                facing = transform.eulerAngles.y;
            }
            else
            {
                Transform point = transform.GetChild(next++ % transform.childCount);
                position = point.position;
                facing = point.eulerAngles.y;
            }
            LastFacing = facing;
        }

        void OnDrawGizmos()
        {
            Gizmos.color = Color.cyan;
            foreach (Transform point in transform) Gizmos.DrawWireSphere(point.position, 0.3f);
        }
    }
}
