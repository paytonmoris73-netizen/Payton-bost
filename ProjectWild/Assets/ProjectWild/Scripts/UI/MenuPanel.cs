using System;
using ProjectWild.Player;
using UnityEngine;

namespace ProjectWild.UI
{
    /// <summary>Base class for the poke button panels.</summary>
    public abstract class MenuPanel : MonoBehaviour
    {
        public VRPlayerController player;
        public Material buttonMaterial;
        public Mesh buttonMesh;

        protected WorldButton Button(string text, int row, Action action) =>
            WorldButton.Create(transform, new Vector3(0f, -row * 0.11f, 0f), text, buttonMaterial, buttonMesh, player, action);

        protected bool Ready => player != null && buttonMaterial != null && buttonMesh != null;

        public void Open(Vector3 position, Quaternion rotation)
        {
            transform.SetPositionAndRotation(position, rotation);
            gameObject.SetActive(true);
        }

        public void Close() => gameObject.SetActive(false);
    }
}
