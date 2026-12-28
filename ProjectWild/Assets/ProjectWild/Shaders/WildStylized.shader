// Single pass, texture free: vertex colour x tint, one sun, sky/ground ambient, fog.
Shader "ProjectWild/Stylized"
{
    Properties
    {
        _BaseColor ("Tint", Color) = (1,1,1,1)
        _SkyColor ("Sky ambient", Color) = (0.55,0.68,0.8,1)
        _GroundColor ("Ground ambient", Color) = (0.32,0.28,0.24,1)
        _SunColor ("Sun", Color) = (0.95,0.86,0.68,1)
        _SunDirection ("Sun direction", Vector) = (0.4,0.8,-0.3,0)
        _Rim ("Rim light", Range(0,1)) = 0.15
        _Glow ("Self glow", Range(0,1)) = 0
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        Pass
        {
            Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_instancing
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            CBUFFER_START(UnityPerMaterial)
                half4 _BaseColor, _SkyColor, _GroundColor, _SunColor;
                float4 _SunDirection;
                half _Rim, _Glow;
            CBUFFER_END

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS : NORMAL;
                half4 color : COLOR;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };
            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                half3 color : COLOR;
                half fog : TEXCOORD0;
                UNITY_VERTEX_OUTPUT_STEREO
            };

            Varyings vert(Attributes v)
            {
                Varyings o = (Varyings)0;
                UNITY_SETUP_INSTANCE_ID(v);
                UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
                float3 world = TransformObjectToWorld(v.positionOS.xyz);
                half3 n = TransformObjectToWorldNormal(v.normalOS);
                half3 view = normalize(GetWorldSpaceViewDir(world));
                half sun = saturate(dot(n, normalize(_SunDirection.xyz)) * 0.8 + 0.2);
                half3 light = lerp(_GroundColor.rgb, _SkyColor.rgb, n.y * 0.5 + 0.5) + _SunColor.rgb * sun;
                half rim = pow(1.0 - saturate(dot(n, view)), 3.0) * _Rim;
                o.positionCS = TransformWorldToHClip(world);
                // Lit per vertex: cheap, and the meshes are dense enough for it.
                o.color = v.color.rgb * _BaseColor.rgb * lerp(light, half3(1.25, 1.25, 1.25), _Glow) + rim * _SkyColor.rgb;
                o.fog = ComputeFogFactor(o.positionCS.z);
                return o;
            }

            half4 frag(Varyings i) : SV_Target
            {
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
                return half4(MixFog(i.color, i.fog), 1);
            }
            ENDHLSL
        }
    }
}
